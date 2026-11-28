BEGIN;

ALTER TABLE proof."EventSettings" ADD COLUMN IF NOT EXISTS "cancelHours" INTEGER;
ALTER TABLE proof."EventSettings"
  ADD COLUMN IF NOT EXISTS "refundOnCheckIn" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS proof."EventReservation" (
  "backerId" TEXT NOT NULL,
  "guestName" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "checkedInAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "refundId" TEXT,
  "refundStatus" TEXT,
  "refundAttemptedAt" TIMESTAMP(3),
  CONSTRAINT "EventReservation_pkey" PRIMARY KEY ("backerId"),
  CONSTRAINT "EventReservation_backerId_fkey" FOREIGN KEY ("backerId")
    REFERENCES proof."Backer"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "EventReservation_code_key" ON proof."EventReservation"("code");
ALTER TABLE proof."EventReservation" ENABLE ROW LEVEL SECURITY;

COMMIT;
