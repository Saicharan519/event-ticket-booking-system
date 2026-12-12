-- AlterTable: Add location fields (with temporary backfill defaults for existing rows) and optional poster_url
ALTER TABLE "events"
  ADD COLUMN "city" VARCHAR(100) NOT NULL DEFAULT 'Mumbai',
  ADD COLUMN "state" VARCHAR(100) NOT NULL DEFAULT 'Maharashtra',
  ADD COLUMN "country" VARCHAR(100) NOT NULL DEFAULT 'India',
  ADD COLUMN "poster_url" VARCHAR(500);

-- Remove temporary defaults on city and state so all future inserts specify them explicitly
ALTER TABLE "events"
  ALTER COLUMN "city" DROP DEFAULT,
  ALTER COLUMN "state" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "events_city_idx" ON "events"("city");
