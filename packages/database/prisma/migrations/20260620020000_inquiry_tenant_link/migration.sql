-- Add optional tenantId to Inquiry so customer→restaurant messages are queryable
ALTER TABLE "Inquiry" ADD COLUMN IF NOT EXISTS "tenantId" TEXT;

ALTER TABLE "Inquiry"
  ADD CONSTRAINT "Inquiry_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL
  ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "Inquiry_tenantId_idx" ON "Inquiry"("tenantId");
