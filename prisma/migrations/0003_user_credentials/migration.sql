ALTER TABLE "Participant" ADD COLUMN "username" TEXT;
ALTER TABLE "Participant" ADD COLUMN "passwordHash" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Participant" ADD COLUMN "passwordHint" TEXT;

UPDATE "Participant" SET "username" = lower("publicId") WHERE "username" IS NULL OR "username" = '';

ALTER TABLE "Participant" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "Participant_username_key" ON "Participant"("username");
