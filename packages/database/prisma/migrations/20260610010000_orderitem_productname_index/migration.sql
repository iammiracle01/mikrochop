-- Index for the top-products analytics aggregation (groupBy productName in tenant.getAnalytics).
CREATE INDEX IF NOT EXISTS "OrderItem_productName_idx" ON "OrderItem"("productName");
