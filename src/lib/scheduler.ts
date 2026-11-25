import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';

let lastCheck = 0;

export async function publishDueScheduledArticles(): Promise<void> {
  const now = Date.now();
  if (now - lastCheck < 30_000) return;
  lastCheck = now;

  try {
    const due = await prisma.article.findMany({
      where: {
        status: ArticleStatus.SCHEDULED,
        scheduledAt: { lte: new Date() },
      },
      select: { id: true, scheduledAt: true },
    });

    if (due.length === 0) return;

    await prisma.$transaction(
      due.map((article) =>
        prisma.article.update({
          where: { id: article.id },
          data: {
            status: ArticleStatus.PUBLISHED,
            publishedAt: article.scheduledAt ?? new Date(),
            scheduledAt: null,
          },
        })
      )
    );
  } catch (err) {
    console.error('[Scheduler] Error promoting scheduled articles:', err);
  }
}
