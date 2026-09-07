ALTER TABLE "Participant" ADD COLUMN "name" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Genre" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE "ParticipantAssignment" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "genreId" TEXT NOT NULL,
    "sampleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ParticipantAssignment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ParticipantAssignment_participantId_genreId_key" ON "ParticipantAssignment"("participantId", "genreId");
CREATE INDEX "ParticipantAssignment_participantId_idx" ON "ParticipantAssignment"("participantId");

ALTER TABLE "ParticipantAssignment" ADD CONSTRAINT "ParticipantAssignment_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ParticipantAssignment" ADD CONSTRAINT "ParticipantAssignment_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "Genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ParticipantAssignment" ADD CONSTRAINT "ParticipantAssignment_sampleId_fkey" FOREIGN KEY ("sampleId") REFERENCES "AudiobookSample"("id") ON DELETE CASCADE ON UPDATE CASCADE;
