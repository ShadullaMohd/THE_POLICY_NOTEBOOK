import { NextRequest, NextResponse } from 'next/server';
import { queryRelatedArticles } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const related = await queryRelatedArticles(slug);
    return NextResponse.json({ success: true, data: related });
  } catch (err) {
    console.error('Related articles error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load related articles.' },
      { status: 500 }
    );
  }
}
