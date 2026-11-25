import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { sendEmail } from '@/lib/email';

const subscribeSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(254),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = subscribeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Invalid email address.' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });

    if (existing) {
      if (existing.isActive) {
        return NextResponse.json(
          {
            success: false,
            message: 'This email address is already subscribed to The Policy Notebook briefing.',
          },
          { status: 409 }
        );
      }

      const reactivated = await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: { isActive: true, subscribedAt: new Date(), unsubscribedAt: null },
      });

      return NextResponse.json({
        success: true,
        data: { id: reactivated.id, email: reactivated.email },
        message: 'Welcome back. Your subscription to The Policy Notebook briefing has been reactivated.',
      });
    }

    const subscriber = await prisma.newsletterSubscriber.create({ data: { email } });
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const unsubscribeUrl = `${siteUrl}/unsubscribe/${subscriber.unsubscribeToken}`;

    sendEmail({
      to: subscriber.email,
      subject: 'Welcome to The Policy Notebook — Policy Research & Analysis',
      html: `
        <div style="font-family: Georgia, serif; color: #2d2d2d; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a3a5c;">The Policy Notebook</h2>
          <p>Thank you for subscribing to our weekly policy research and editorial briefing.</p>
          <p>You will receive long-form analysis on Indian governance, public policy, economy, and international relations.</p>
          <p style="font-size: 12px; color: #666;">
            To unsubscribe at any time, visit: <a href="${unsubscribeUrl}">${unsubscribeUrl}</a>
          </p>
        </div>
      `,
    }).catch((err) => console.error('[Newsletter] Confirmation dispatch error:', err));

    return NextResponse.json(
      {
        success: true,
        data: { id: subscriber.id, email: subscriber.email },
        message: 'Subscribed successfully. You will receive our latest policy research and analysis.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Newsletter subscribe error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to process subscription.' },
      { status: 500 }
    );
  }
}
