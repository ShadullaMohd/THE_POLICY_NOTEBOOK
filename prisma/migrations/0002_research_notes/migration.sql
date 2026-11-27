-- CreateTable
CREATE TABLE "research_topics" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "research_topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_notes" (
    "id" TEXT NOT NULL,
    "researchId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "sourceName" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "research_notes_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "articles" ADD COLUMN "researchTopicId" TEXT;

-- CreateIndex
CREATE INDEX "research_topics_createdById_idx" ON "research_topics"("createdById");

-- CreateIndex
CREATE INDEX "research_topics_updatedAt_idx" ON "research_topics"("updatedAt" DESC);

-- CreateIndex
CREATE INDEX "research_notes_researchId_sortOrder_idx" ON "research_notes"("researchId", "sortOrder");

-- CreateIndex
CREATE INDEX "articles_researchTopicId_idx" ON "articles"("researchTopicId");

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_researchTopicId_fkey" FOREIGN KEY ("researchTopicId") REFERENCES "research_topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_topics" ADD CONSTRAINT "research_topics_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_notes" ADD CONSTRAINT "research_notes_researchId_fkey" FOREIGN KEY ("researchId") REFERENCES "research_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
