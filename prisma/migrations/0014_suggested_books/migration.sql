-- Suggested books curated by admin (optionally linked to a voice character).

CREATE TABLE "SuggestedBook" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "narrator" TEXT,
    "translator" TEXT,
    "url" TEXT,
    "description" TEXT,
    "characterName" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SuggestedBook_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SuggestedBook_isActive_order_idx" ON "SuggestedBook"("isActive", "order");
CREATE INDEX "SuggestedBook_characterName_isActive_order_idx" ON "SuggestedBook"("characterName", "isActive", "order");
