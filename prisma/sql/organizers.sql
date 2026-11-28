BEGIN;

CREATE TABLE proof."Organizer" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL
);

CREATE TABLE proof."OrganizerSession" (
  "tokenHash" TEXT PRIMARY KEY,
  "organizerId" TEXT NOT NULL REFERENCES proof."Organizer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "expiresAt" TIMESTAMP(3) NOT NULL
);

ALTER TABLE proof."EventSettings" ADD COLUMN "organizerId" TEXT REFERENCES proof."Organizer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "EventSettings_organizerId_idx" ON proof."EventSettings"("organizerId");
CREATE INDEX "OrganizerSession_expiresAt_idx" ON proof."OrganizerSession"("expiresAt");
ALTER TABLE proof."Organizer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE proof."OrganizerSession" ENABLE ROW LEVEL SECURITY;

COMMIT;
