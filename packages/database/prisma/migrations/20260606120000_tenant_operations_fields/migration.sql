-- AlterTable
-- Adds operational fields to Tenant: opening hours, order-acceptance pause,
-- delivery config, prep time, tax & charges, geo, socials, storefront notice,
-- and compliance IDs. All additive — nullable or defaulted, no data loss.
ALTER TABLE "Tenant"
  ADD COLUMN "openingHours"             JSONB,
  ADD COLUMN "isAcceptingOrders"        BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "deliveryFee"              DECIMAL(10,2),
  ADD COLUMN "minOrderAmount"           DECIMAL(10,2),
  ADD COLUMN "deliveryRadiusKm"         DOUBLE PRECISION,
  ADD COLUMN "estimatedDeliveryMinutes" INTEGER,
  ADD COLUMN "avgPrepMinutes"           INTEGER,
  ADD COLUMN "taxRate"                  DOUBLE PRECISION,
  ADD COLUMN "serviceChargeRate"        DOUBLE PRECISION,
  ADD COLUMN "packagingFee"             DECIMAL(10,2),
  ADD COLUMN "latitude"                 DOUBLE PRECISION,
  ADD COLUMN "longitude"                DOUBLE PRECISION,
  ADD COLUMN "landmark"                 TEXT,
  ADD COLUMN "whatsapp"                 TEXT,
  ADD COLUMN "instagram"                TEXT,
  ADD COLUMN "announcement"             TEXT,
  ADD COLUMN "businessRegNumber"        TEXT,
  ADD COLUMN "taxId"                    TEXT;
