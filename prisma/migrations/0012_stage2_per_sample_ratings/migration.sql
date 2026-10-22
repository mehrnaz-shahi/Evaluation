-- Rebuild Stage2Evaluation for per-sample music/narrator/narrative ratings.
-- Existing stage-2 evaluation rows are cleared because the shape is incompatible.

DELETE FROM "Stage2Evaluation";

ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "rating";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "comment";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "tone";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "pace";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "energy";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "mood";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "music";

ALTER TABLE "Stage2Evaluation" ADD COLUMN "freeMusic" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Stage2Evaluation" ADD COLUMN "freeNarrator" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Stage2Evaluation" ADD COLUMN "freeNarrative" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Stage2Evaluation" ADD COLUMN "premiumMusic" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Stage2Evaluation" ADD COLUMN "premiumNarrator" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Stage2Evaluation" ADD COLUMN "premiumNarrative" INTEGER NOT NULL DEFAULT 3;

ALTER TABLE "Stage2Evaluation" ALTER COLUMN "freeMusic" DROP DEFAULT;
ALTER TABLE "Stage2Evaluation" ALTER COLUMN "freeNarrator" DROP DEFAULT;
ALTER TABLE "Stage2Evaluation" ALTER COLUMN "freeNarrative" DROP DEFAULT;
ALTER TABLE "Stage2Evaluation" ALTER COLUMN "premiumMusic" DROP DEFAULT;
ALTER TABLE "Stage2Evaluation" ALTER COLUMN "premiumNarrator" DROP DEFAULT;
ALTER TABLE "Stage2Evaluation" ALTER COLUMN "premiumNarrative" DROP DEFAULT;
