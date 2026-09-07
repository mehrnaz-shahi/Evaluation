CREATE TABLE "Participant" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Participant_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Participant_publicId_key" ON "Participant"("publicId");

CREATE TABLE "Genre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Genre_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Genre_name_key" ON "Genre"("name");

CREATE TABLE "AudiobookSample" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "coverImage" TEXT,
    "audioUrl" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "genreId" TEXT NOT NULL,
    CONSTRAINT "AudiobookSample_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AudiobookSample_slug_key" ON "AudiobookSample"("slug");
CREATE INDEX "AudiobookSample_genreId_order_idx" ON "AudiobookSample"("genreId", "order");
CREATE INDEX "AudiobookSample_isActive_order_idx" ON "AudiobookSample"("isActive", "order");
ALTER TABLE "AudiobookSample" ADD CONSTRAINT "AudiobookSample_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "Genre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Evaluation" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "sampleId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Evaluation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Evaluation_participantId_sampleId_key" ON "Evaluation"("participantId", "sampleId");
CREATE INDEX "Evaluation_participantId_createdAt_idx" ON "Evaluation"("participantId", "createdAt");
CREATE INDEX "Evaluation_sampleId_createdAt_idx" ON "Evaluation"("sampleId", "createdAt");
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_sampleId_fkey" FOREIGN KEY ("sampleId") REFERENCES "AudiobookSample"("id") ON DELETE CASCADE ON UPDATE CASCADE;
