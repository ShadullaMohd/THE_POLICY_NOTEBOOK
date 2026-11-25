import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/gif') {
    const sig = buffer.toString('ascii', 0, 6);
    return sig === 'GIF87a' || sig === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

export async function uploadImageAsset(params: {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}): Promise<{ filename: string; url: string; storageMode: 'supabase' | 'local' }> {
  const ext = ALLOWED_EXT[params.mimeType];
  if (!ext) {
    throw new Error('Only JPG, PNG, GIF, and WebP images are permitted.');
  }
  if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('Image exceeds the 5 MB file size limit.');
  }
  if (!hasValidImageSignature(params.buffer, params.mimeType)) {
    throw new Error('File contents do not match a valid image signature.');
  }

  const filename = `${crypto.randomUUID()}${ext}`;

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'media';

  if (supabaseUrl && supabaseKey) {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
    });

    const { error } = await supabase.storage
      .from(bucket)
      .upload(filename, params.buffer, {
        contentType: params.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filename);
    return { filename, url: data.publicUrl, storageMode: 'supabase' };
  }

  // On Vercel without Supabase Storage configured, local disk is read-only/ephemeral
  if (process.env.VERCEL) {
    throw new Error(
      'Image upload requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables on Vercel.'
    );
  }

  // Local development fallback -> public/uploads/
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  fs.writeFileSync(path.join(uploadDir, filename), params.buffer);
  return { filename, url: `/uploads/${filename}`, storageMode: 'local' };
}
