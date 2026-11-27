import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { invalidateContentCache } from '@/lib/cache';

let lastCheck = 0;
let inFlightCheck: Promise<void> | null = null;

export async function publishDueScheduledArticles(): Promise<void> {
  const now = Date.now();
  if (now - lastCheck < 30_000) return;
  if (inFlightCheck) return inFlightCheck;

  lastCheck = now;
  inFlightCheck = (async () => {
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

      invalidateContentCache();
    } catch (err) {
      console.error('[Scheduler] Error promoting scheduled articles:', err);
    } finally {
      inFlightCheck = null;
    }
  })();

  return inFlightCheck;
}

export function triggerScheduledPublishCheck(): void {
  const now = Date.now();
  if (now - lastCheck < 30_000 || inFlightCheck) return;
  void publishDueScheduledArticles();
}
