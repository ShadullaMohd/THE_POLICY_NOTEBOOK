import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const subscriber = await prisma.newsletterSubscriber.findUnique({
      where: { unsubscribeToken: token },
    });

    if (!subscriber) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired unsubscribe token.' },
        { status: 404 }
      );
    }

    if (!subscriber.isActive) {
      return NextResponse.json({
        success: true,
        data: { email: subscriber.email, alreadyUnsubscribed: true },
        message: 'This email address is already unsubscribed.',
      });
    }

    await prisma.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: { isActive: false, unsubscribedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      data: { email: subscriber.email, alreadyUnsubscribed: false },
      message: 'You have been unsubscribed from The Policy Notebook newsletter.',
    });
  } catch (err) {
    console.error('Newsletter unsubscribe error:', err);
    return NextResponse.json({ success: false, message: 'Failed to unsubscribe.' }, { status: 500 });
  }
}
