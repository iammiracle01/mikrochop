-- Split-settlement payout fields on Tenant.
ALTER TABLE "Tenant"
  ADD COLUMN IF NOT EXISTS "paymentProvider"       TEXT DEFAULT 'paystack',
  ADD COLUMN IF NOT EXISTS "bankCode"              TEXT,
  ADD COLUMN IF NOT EXISTS "bankAccountNumber"     TEXT,
  ADD COLUMN IF NOT EXISTS "bankAccountName"       TEXT,
  ADD COLUMN IF NOT EXISTS "paystackSubaccount"    TEXT,
  ADD COLUMN IF NOT EXISTS "flutterwaveSubaccount" TEXT;
