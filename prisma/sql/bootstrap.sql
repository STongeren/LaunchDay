-- Baseline generated from the Prisma models at 173c359.
-- Use only for a fresh Proof schema. Existing tables need a migration review.
BEGIN;
CREATE SCHEMA IF NOT EXISTS proof;
SET LOCAL search_path TO proof, pg_catalog;

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "blurb" TEXT NOT NULL,
    "sellerName" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "depositCents" INTEGER NOT NULL,
    "deliveryEstimate" TEXT NOT NULL,
    "founderNameKey" TEXT NOT NULL,
    "founderAccountKey" TEXT,
    "founderEmailDomain" TEXT,
    "adminToken" TEXT NOT NULL,
    "onBoard" BOOLEAN NOT NULL DEFAULT true,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "visits" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignBranding" (
    "campaignId" TEXT NOT NULL,
    "style" TEXT NOT NULL,
    "image" BYTEA NOT NULL,

    CONSTRAINT "CampaignBranding_pkey" PRIMARY KEY ("campaignId")
);

-- CreateTable
CREATE TABLE "Backer" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "emailKey" TEXT NOT NULL,
    "emailDomain" TEXT NOT NULL,
    "nameKey" TEXT,
    "accountKey" TEXT,
    "cardKey" TEXT,
    "ipKey" TEXT,
    "source" TEXT NOT NULL,
    "molliePaymentId" TEXT,
    "mode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "refundToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Backer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimPayment" (
    "id" TEXT NOT NULL,
    "amountValue" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "redirectUrl" TEXT NOT NULL,
    "webhookUrl" TEXT,
    "metadata" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "method" TEXT,
    "details" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "SimPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimRefund" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "amountValue" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SimRefund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Snapshot" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Backer_molliePaymentId_key" ON "Backer"("molliePaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "Backer_refundToken_key" ON "Backer"("refundToken");

-- AddForeignKey
ALTER TABLE "CampaignBranding" ADD CONSTRAINT "CampaignBranding_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Backer" ADD CONSTRAINT "Backer_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimRefund" ADD CONSTRAINT "SimRefund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "SimPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Snapshot" ADD CONSTRAINT "Snapshot_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Campaign" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignBranding" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Backer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SimPayment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SimRefund" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Snapshot" ENABLE ROW LEVEL SECURITY;

COMMIT;
