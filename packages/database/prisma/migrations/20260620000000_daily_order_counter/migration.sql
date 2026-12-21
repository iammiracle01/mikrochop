-- Add daily order counter reset support
-- orderCounterDate tracks which day the counter last ran; when a new day starts
-- the service resets orderCounter to 0 and updates orderCounterDate atomically.

ALTER TABLE "Tenant" ADD COLUMN "orderCounterDate" TIMESTAMP(3) NOT NULL DEFAULT NOW();
