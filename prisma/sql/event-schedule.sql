-- Add structured event schedules to the private Supabase schema.
BEGIN;

CREATE TABLE IF NOT EXISTS proof."EventSettings" (
  "campaignId" TEXT NOT NULL,
  "startAt" TIMESTAMP(3) NOT NULL,
  "timeZone" TEXT NOT NULL,
  CONSTRAINT "EventSettings_pkey" PRIMARY KEY ("campaignId"),
  CONSTRAINT "EventSettings_campaignId_fkey" FOREIGN KEY ("campaignId")
    REFERENCES proof."Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE proof."EventSettings" ENABLE ROW LEVEL SECURITY;

COMMIT;
