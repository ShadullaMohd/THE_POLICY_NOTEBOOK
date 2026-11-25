import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditLog } from '@/lib/audit';
import { sendEmail } from '@/lib/email';
import { sanitizePlainText } from '@/lib/helpers';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please provide a valid email address'),
  type: z.enum(['editorial', 'pitch', 'correction', 'general']).default('general'),
  subject: z.string().trim().min(3, 'Please provide a subject').max(200),
  message: z.string().trim().min(20, 'Message must be at least 20 characters').max(5000),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const name = sanitizePlainText(parsed.data.name);
    const email = parsed.data.email.toLowerCase();
    const type = parsed.data.type;
    const subject = sanitizePlainText(parsed.data.subject);
    const message = sanitizePlainText(parsed.data.message);

    await recordAuditLog({
      action: 'contact_submission',
      entityType: 'contact',
      entityId: email,
      details: { name, email, type, subject, message },
    });

    const editorialEmail = process.env.ADMIN_EMAIL || 'editorial@thepolicynotebook.in';
    sendEmail({
      to: editorialEmail,
      subject: `[The Policy Notebook — ${type.toUpperCase()}] ${subject}`,
      html: `
        <p><strong>From:</strong> ${name} (${email})</p>
        <p><strong>Inquiry Type:</strong> ${type}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <hr />
        <p>${message.replace(/\n/g, '<br />')}</p>
      `,
    }).catch((err) => console.error('[Contact] Email error:', err));

    return NextResponse.json(
      {
        success: true,
        data: { received: true },
        message: 'Thank you for writing to The Policy Notebook. Our editorial desk has logged your submission.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Contact form error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to submit your message.' },
      { status: 500 }
    );
  }
}
