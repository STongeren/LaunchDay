ALTER TABLE proof."EventSettings"
  ADD COLUMN IF NOT EXISTS "eventType" TEXT,
  ADD COLUMN IF NOT EXISTS "customEventType" TEXT;
