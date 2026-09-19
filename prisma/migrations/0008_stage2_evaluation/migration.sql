-- AlterTable
ALTER TABLE "Participant" ADD COLUMN "voiceCharacter" TEXT;

-- CreateTable
CREATE TABLE "Stage2Evaluation" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "sampleId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL DEFAULT '',
    "tone" INTEGER NOT NULL,
    "pace" INTEGER NOT NULL,
    "energy" INTEGER NOT NULL,
    "mood" INTEGER NOT NULL,
    "music" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Stage2Evaluation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Stage2Evaluation_participantId_sampleId_key" ON "Stage2Evaluation"("participantId", "sampleId");

-- CreateIndex
CREATE INDEX "Stage2Evaluation_participantId_createdAt_idx" ON "Stage2Evaluation"("participantId", "createdAt");

-- AddForeignKey
ALTER TABLE "Stage2Evaluation" ADD CONSTRAINT "Stage2Evaluation_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stage2Evaluation" ADD CONSTRAINT "Stage2Evaluation_sampleId_fkey" FOREIGN KEY ("sampleId") REFERENCES "AudiobookSample"("id") ON DELETE CASCADE ON UPDATE CASCADE;
