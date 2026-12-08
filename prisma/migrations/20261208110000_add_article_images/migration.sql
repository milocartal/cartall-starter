ALTER TYPE "FilePurpose" ADD VALUE 'ARTICLE_IMAGE';

ALTER TABLE "file" ADD COLUMN "articleId" TEXT;

CREATE INDEX "file_articleId_idx" ON "file"("articleId");

ALTER TABLE "file"
ADD CONSTRAINT "file_articleId_fkey"
FOREIGN KEY ("articleId") REFERENCES "article"("id") ON DELETE SET NULL ON UPDATE CASCADE;
