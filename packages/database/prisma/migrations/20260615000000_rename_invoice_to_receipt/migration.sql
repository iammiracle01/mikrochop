-- Rename the Invoice domain to Receipt (data-preserving).
-- Tables, enum, columns, constraints and indexes are renamed in place so no
-- data is lost and the resulting names match the Prisma schema exactly.

-- ── Enum type ──────────────────────────────────────────────────────────────
ALTER TYPE "InvoiceStatus" RENAME TO "ReceiptStatus";

-- ── Tables ─────────────────────────────────────────────────────────────────
ALTER TABLE "Invoice"     RENAME TO "Receipt";
ALTER TABLE "InvoiceItem" RENAME TO "ReceiptItem";

-- ── Columns ────────────────────────────────────────────────────────────────
ALTER TABLE "Receipt"     RENAME COLUMN "invoiceNumber" TO "receiptNumber";
ALTER TABLE "ReceiptItem" RENAME COLUMN "invoiceId"     TO "receiptId";
ALTER TABLE "Tenant"      RENAME COLUMN "invoiceCounter" TO "receiptCounter";

-- ── Primary keys ───────────────────────────────────────────────────────────
ALTER TABLE "Receipt"     RENAME CONSTRAINT "Invoice_pkey"     TO "Receipt_pkey";
ALTER TABLE "ReceiptItem" RENAME CONSTRAINT "InvoiceItem_pkey" TO "ReceiptItem_pkey";

-- ── Foreign keys ───────────────────────────────────────────────────────────
ALTER TABLE "Receipt"     RENAME CONSTRAINT "Invoice_tenantId_fkey"       TO "Receipt_tenantId_fkey";
ALTER TABLE "Receipt"     RENAME CONSTRAINT "Invoice_orderId_fkey"        TO "Receipt_orderId_fkey";
ALTER TABLE "Receipt"     RENAME CONSTRAINT "Invoice_customerId_fkey"     TO "Receipt_customerId_fkey";
ALTER TABLE "ReceiptItem" RENAME CONSTRAINT "InvoiceItem_invoiceId_fkey"  TO "ReceiptItem_receiptId_fkey";

-- ── Indexes ────────────────────────────────────────────────────────────────
ALTER INDEX "Invoice_orderId_key"                 RENAME TO "Receipt_orderId_key";
ALTER INDEX "Invoice_tenantId_idx"                RENAME TO "Receipt_tenantId_idx";
ALTER INDEX "Invoice_customerId_idx"              RENAME TO "Receipt_customerId_idx";
ALTER INDEX "Invoice_status_idx"                  RENAME TO "Receipt_status_idx";
ALTER INDEX "Invoice_tenantId_invoiceNumber_key"  RENAME TO "Receipt_tenantId_receiptNumber_key";
ALTER INDEX "InvoiceItem_invoiceId_idx"           RENAME TO "ReceiptItem_receiptId_idx";
