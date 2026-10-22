-- Clear incompatible stage-2 evaluation/assignment rows before reshaping.
DELETE FROM "Stage2Evaluation";
DELETE FROM "ParticipantAssignment"
WHERE "sampleId" IN (SELECT "id" FROM "AudiobookSample" WHERE "stage" = 2);

-- Drop old Stage2Evaluation sample relation
DROP INDEX IF EXISTS "Stage2Evaluation_participantId_sampleId_key";
ALTER TABLE "Stage2Evaluation" DROP CONSTRAINT IF EXISTS "Stage2Evaluation_sampleId_fkey";
ALTER TABLE "Stage2Evaluation" DROP COLUMN IF EXISTS "sampleId";

-- Create Stage2Group
CREATE TABLE "Stage2Group" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "genreId" TEXT NOT NULL,
    "freeSampleId" TEXT NOT NULL,
    "premiumSampleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Stage2Group_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Stage2Group_freeSampleId_key" ON "Stage2Group"("freeSampleId");
CREATE UNIQUE INDEX "Stage2Group_premiumSampleId_key" ON "Stage2Group"("premiumSampleId");
CREATE INDEX "Stage2Group_isActive_order_idx" ON "Stage2Group"("isActive", "order");
CREATE INDEX "Stage2Group_genreId_order_idx" ON "Stage2Group"("genreId", "order");

ALTER TABLE "Stage2Group" ADD CONSTRAINT "Stage2Group_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "Genre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Stage2Group" ADD CONSTRAINT "Stage2Group_freeSampleId_fkey" FOREIGN KEY ("freeSampleId") REFERENCES "AudiobookSample"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Stage2Group" ADD CONSTRAINT "Stage2Group_premiumSampleId_fkey" FOREIGN KEY ("premiumSampleId") REFERENCES "AudiobookSample"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Create participant ↔ group assignments
CREATE TABLE "ParticipantStage2GroupAssignment" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParticipantStage2GroupAssignment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ParticipantStage2GroupAssignment_participantId_groupId_key" ON "ParticipantStage2GroupAssignment"("participantId", "groupId");
CREATE INDEX "ParticipantStage2GroupAssignment_participantId_idx" ON "ParticipantStage2GroupAssignment"("participantId");
CREATE INDEX "ParticipantStage2GroupAssignment_participantId_sortOrder_idx" ON "ParticipantStage2GroupAssignment"("participantId", "sortOrder");

ALTER TABLE "ParticipantStage2GroupAssignment" ADD CONSTRAINT "ParticipantStage2GroupAssignment_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ParticipantStage2GroupAssignment" ADD CONSTRAINT "ParticipantStage2GroupAssignment_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Stage2Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Reshape Stage2Evaluation around groups
ALTER TABLE "Stage2Evaluation" ADD COLUMN "groupId" TEXT NOT NULL;
ALTER TABLE "Stage2Evaluation" ADD COLUMN "preferredTier" TEXT NOT NULL;

CREATE UNIQUE INDEX "Stage2Evaluation_participantId_groupId_key" ON "Stage2Evaluation"("participantId", "groupId");
ALTER TABLE "Stage2Evaluation" ADD CONSTRAINT "Stage2Evaluation_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Stage2Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
