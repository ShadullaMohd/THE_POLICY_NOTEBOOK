import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string | null;
  role: UserRole;
  authorId?: string | null;
}

const AUTH_CACHE_TTL_MS = 15_000;
const authUserCache = new Map<string, { user: AuthUser | null; expiresAt: number }>();

export function invalidateAuthUserCache(userId?: string): void {
  if (userId) {
    authUserCache.delete(userId);
  } else {
    authUserCache.clear();
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production.');
    }
    return 'dev-only-policynotebook-next-jwt-secret';
  }
  return secret;
}

export function getJwtRefreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_REFRESH_SECRET must be set in production.');
    }
    return 'dev-only-policynotebook-next-refresh-secret';
  }
  return secret;
}

export function signAccessToken(payload: AuthUser): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function signRefreshToken(payload: { id: string }): string {
  const expiresIn = (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getJwtRefreshSecret(), { expiresIn });
}

export function setAuthCookiesOnResponse(
  res: NextResponse,
  accessToken: string,
  refreshToken: string
): void {
  const isSecure = Boolean(
    process.env.VERCEL || (process.env.NEXT_PUBLIC_SITE_URL || '').startsWith('https://')
  );
  res.cookies.set('policynotebook_token', accessToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60,
  });
  res.cookies.set('policynotebook_refresh', refreshToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearAuthCookiesOnResponse(res: NextResponse): void {
  res.cookies.delete('policynotebook_token');
  res.cookies.delete('policynotebook_refresh');
}

export async function getAuthUserFromRequest(req?: NextRequest): Promise<AuthUser | null> {
  try {
    let token: string | null = null;
    if (req) {
      const authHeader = req.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      } else {
        token = req.cookies.get('policynotebook_token')?.value ?? null;
      }
    } else {
      const cookieStore = await cookies();
      token = cookieStore.get('policynotebook_token')?.value ?? null;
    }

    if (!token) return null;

    const decoded = jwt.verify(token, getJwtSecret()) as AuthUser;
    const now = Date.now();
    const cached = authUserCache.get(decoded.id);
    if (cached && cached.expiresAt > now) {
      return cached.user;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { author: { select: { id: true } } },
    });

    if (!user || !user.isActive) {
      authUserCache.set(decoded.id, { user: null, expiresAt: now + AUTH_CACHE_TTL_MS });
      return null;
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      authorId: user.author?.id ?? null,
    };
    authUserCache.set(decoded.id, { user: authUser, expiresAt: now + AUTH_CACHE_TTL_MS });
    return authUser;
  } catch {
    return null;
  }
}

export function isCmsStaffUser(role?: UserRole | null): boolean {
  if (!role) return false;
  if (!isMultiRoleWorkflowEnabled()) {
    return role === 'ADMIN';
  }
  return role === 'ADMIN' || role === 'EDITOR' || role === 'AUTHOR' || role === 'CONTRIBUTOR';
}

export function hasCmsRole(user: AuthUser | null, ...multiRoleAllowed: UserRole[]): boolean {
  if (!user) return false;
  const allowed: UserRole[] = isMultiRoleWorkflowEnabled() ? multiRoleAllowed : ['ADMIN'];
  return allowed.includes(user.role);
}

export function verifyMutationOrigin(req: NextRequest): boolean {
  if (req.headers.get('authorization')?.startsWith('Bearer ')) return true;
  const origin = req.headers.get('origin');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  if (!origin) return true;
  if (origin.startsWith(siteUrl) || origin.startsWith('http://localhost:') || origin.startsWith('https://')) {
    // Allow matching deployment domain
    const host = req.headers.get('host');
    if (host && origin.includes(host)) return true;
    return origin.startsWith(siteUrl) || origin.startsWith('http://localhost:');
  }
  return false;
}
