-- Remove PICKUP from OrderType enum (PostgreSQL requires recreating the type)
ALTER TYPE "OrderType" RENAME TO "OrderType_old";
CREATE TYPE "OrderType" AS ENUM ('DELIVERY', 'DINE_IN', 'TAKEOUT');
ALTER TABLE "Order" ALTER COLUMN "type" TYPE "OrderType" USING "type"::text::"OrderType";
DROP TYPE "OrderType_old";

-- Drop enablePickup column from Tenant (IF EXISTS handles already-dropped case)
ALTER TABLE "Tenant" DROP COLUMN IF EXISTS "enablePickup";

-- Add whatsapp field if not already present
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "whatsapp" TEXT;
