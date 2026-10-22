-- Book author on compare groups + optional user review comment on evaluations.

ALTER TABLE "Stage2Group" ADD COLUMN IF NOT EXISTS "author" TEXT;

ALTER TABLE "Stage2Evaluation" ADD COLUMN IF NOT EXISTS "comment" TEXT NOT NULL DEFAULT '';
