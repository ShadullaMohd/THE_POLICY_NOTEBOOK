import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { uploadImageAsset } from '@/lib/supabaseStorage';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const assets = await prisma.mediaAsset.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json({ success: true, data: assets });
  } catch (err) {
    console.error('List media error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load media library.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const altText = formData.get('altText');

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: 'No image file provided.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadImageAsset({
      buffer,
      mimeType: file.type,
      originalName: file.name,
    });

    const asset = await prisma.mediaAsset.create({
      data: {
        filename: uploaded.filename,
        originalName: file.name,
        mimeType: file.type,
        size: buffer.byteLength,
        url: uploaded.url,
        altText: typeof altText === 'string' ? altText : null,
        uploadedBy: user.id,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          id: asset.id,
          url: asset.url,
          filename: asset.filename,
          size: asset.size,
          mimeType: asset.mimeType,
          storageMode: uploaded.storageMode,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to upload image.';
    const status = message.includes('Only JPG') || message.includes('5 MB') || message.includes('signature') ? 400 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}
