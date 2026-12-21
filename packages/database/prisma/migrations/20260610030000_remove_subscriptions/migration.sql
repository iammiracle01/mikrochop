-- Remove subscriptions/billing from the MVP entirely.
-- Drops the Subscription table, the denormalized Tenant.plan column, the two
-- subscription enums, and collapses AnnouncementTarget to ALL only.

DROP TABLE IF EXISTS "Subscription";

ALTER TABLE "Tenant" DROP COLUMN IF EXISTS "plan";

DROP TYPE IF EXISTS "SubscriptionTier";
DROP TYPE IF EXISTS "SubscriptionStatus";

-- AnnouncementTarget: collapse plan-tier targeting to ALL only.
ALTER TYPE "AnnouncementTarget" RENAME TO "AnnouncementTarget_old";
CREATE TYPE "AnnouncementTarget" AS ENUM ('ALL');
ALTER TABLE "Announcement" ALTER COLUMN "target" DROP DEFAULT;
ALTER TABLE "Announcement" ALTER COLUMN "target" TYPE "AnnouncementTarget" USING ('ALL'::"AnnouncementTarget");
ALTER TABLE "Announcement" ALTER COLUMN "target" SET DEFAULT 'ALL';
DROP TYPE "AnnouncementTarget_old";
