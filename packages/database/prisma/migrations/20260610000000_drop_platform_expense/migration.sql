-- Remove the PlatformExpense feature entirely.
-- Drops the table and its dedicated enums. The tenant FK is removed with the table.

DROP TABLE IF EXISTS "PlatformExpense";

DROP TYPE IF EXISTS "PlatformExpenseCategory";
DROP TYPE IF EXISTS "PlatformExpenseStatus";
