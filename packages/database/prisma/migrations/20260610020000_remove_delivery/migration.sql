-- Remove delivery from the MVP. Keep DINE_IN, TAKEAWAY, PICKUP (pickup = scheduled).
-- The Order table is empty, so the enum types are recreated cleanly with no data cast risk.

-- ── OrderType: drop DELIVERY ──────────────────────────────────────────────────
ALTER TYPE "OrderType" RENAME TO "OrderType_old";
CREATE TYPE "OrderType" AS ENUM ('DINE_IN', 'TAKEAWAY', 'PICKUP');
ALTER TABLE "Order" ALTER COLUMN "type" TYPE "OrderType" USING ("type"::text::"OrderType");
DROP TYPE "OrderType_old";

-- ── OrderStatus: drop OUT_FOR_DELIVERY, DELIVERED ─────────────────────────────
ALTER TYPE "OrderStatus" RENAME TO "OrderStatus_old";
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED', 'REFUNDED');
ALTER TABLE "Order" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Order" ALTER COLUMN "status" TYPE "OrderStatus" USING ("status"::text::"OrderStatus");
ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'PENDING';
DROP TYPE "OrderStatus_old";

-- ── Drop delivery-specific Order columns ──────────────────────────────────────
ALTER TABLE "Order"
  DROP COLUMN IF EXISTS "deliveryFee",
  DROP COLUMN IF EXISTS "deliveryStreet",
  DROP COLUMN IF EXISTS "deliveryCity",
  DROP COLUMN IF EXISTS "deliveryState",
  DROP COLUMN IF EXISTS "deliveryNotes",
  DROP COLUMN IF EXISTS "deliveredAt";

-- ── Drop delivery config from Tenant settings ─────────────────────────────────
ALTER TABLE "Tenant"
  DROP COLUMN IF EXISTS "enableDelivery",
  DROP COLUMN IF EXISTS "deliveryFee",
  DROP COLUMN IF EXISTS "deliveryRadiusKm",
  DROP COLUMN IF EXISTS "estimatedDeliveryMinutes";
