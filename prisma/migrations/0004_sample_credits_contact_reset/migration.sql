ALTER TABLE "AudiobookSample" ADD COLUMN "author" TEXT;
ALTER TABLE "AudiobookSample" ADD COLUMN "translator" TEXT;
ALTER TABLE "AudiobookSample" ADD COLUMN "narrator" TEXT;

ALTER TABLE "Participant" ADD COLUMN "contactType" TEXT;
ALTER TABLE "Participant" ADD COLUMN "contactValue" TEXT;
ALTER TABLE "Participant" ADD COLUMN "passwordResetToken" TEXT;
ALTER TABLE "Participant" ADD COLUMN "passwordResetExpires" TIMESTAMP(3);

CREATE UNIQUE INDEX "Participant_passwordResetToken_key" ON "Participant"("passwordResetToken");

ALTER TABLE "ParticipantAssignment" ADD COLUMN "isOptional" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ParticipantAssignment" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
