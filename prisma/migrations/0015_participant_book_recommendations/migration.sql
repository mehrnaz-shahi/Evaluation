-- CreateTable
CREATE TABLE "ParticipantBookRecommendation" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "translator" TEXT,
    "url" TEXT,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParticipantBookRecommendation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ParticipantBookRecommendation_participantId_order_idx" ON "ParticipantBookRecommendation"("participantId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "ParticipantBookRecommendation_participantId_order_key" ON "ParticipantBookRecommendation"("participantId", "order");

-- AddForeignKey
ALTER TABLE "ParticipantBookRecommendation" ADD CONSTRAINT "ParticipantBookRecommendation_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
