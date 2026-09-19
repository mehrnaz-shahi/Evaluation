-- AlterTable
ALTER TABLE "AudiobookSample" ADD COLUMN "stage" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "AudiobookSample_stage_isActive_order_idx" ON "AudiobookSample"("stage", "isActive", "order");
