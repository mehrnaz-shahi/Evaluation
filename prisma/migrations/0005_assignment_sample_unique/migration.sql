DELETE FROM "ParticipantAssignment" AS a
USING "ParticipantAssignment" AS b
WHERE a."participantId" = b."participantId"
  AND a."sampleId" = b."sampleId"
  AND a."id" > b."id";

DROP INDEX IF EXISTS "ParticipantAssignment_participantId_genreId_key";

CREATE UNIQUE INDEX IF NOT EXISTS "ParticipantAssignment_participantId_sampleId_key" ON "ParticipantAssignment"("participantId", "sampleId");

CREATE INDEX IF NOT EXISTS "ParticipantAssignment_participantId_genreId_idx" ON "ParticipantAssignment"("participantId", "genreId");
