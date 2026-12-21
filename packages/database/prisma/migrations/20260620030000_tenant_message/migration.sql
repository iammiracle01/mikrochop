CREATE TABLE IF NOT EXISTS "TenantMessage" (
  "id"          TEXT NOT NULL PRIMARY KEY,
  "tenantId"    TEXT NOT NULL,
  "senderName"  TEXT NOT NULL,
  "senderEmail" TEXT NOT NULL,
  "senderPhone" TEXT,
  "subject"     TEXT,
  "message"     TEXT NOT NULL,
  "isRead"      BOOLEAN NOT NULL DEFAULT false,
  "readAt"      TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TenantMessage_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "TenantMessage_tenantId_idx"         ON "TenantMessage"("tenantId");
CREATE INDEX IF NOT EXISTS "TenantMessage_tenantId_isRead_idx"  ON "TenantMessage"("tenantId", "isRead");
CREATE INDEX IF NOT EXISTS "TenantMessage_tenantId_createdAt_idx" ON "TenantMessage"("tenantId", "createdAt");
