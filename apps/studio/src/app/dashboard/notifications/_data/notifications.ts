export interface Notification {
  id: string;
  title: string;
  message: string;
  category: "system" | "billing" | "tenant" | "order" | "security" | "subscription" | "user";
  priority: "info" | "warning" | "critical" | "success";
  read: boolean;
  actionLabel: string | null;
  actionHref: string | null;
  tenantId: string | null;
  tenantName: string | null;
  timestamp: string;
  timestampISO: string;
}

export const notifications: Notification[] = [
  {
    id: "notif_001",
    title: "Subscription payment failed",
    message: "Amala Zone's subscription payment of ₦5,000 failed. The tenant will be suspended in 3 days if not resolved.",
    category: "billing", priority: "critical", read: false,
    actionLabel: "View Subscription", actionHref: "/dashboard/subscriptions/sub_5",
    tenantId: "5", tenantName: "Amala Zone",
    timestamp: "5 mins ago", timestampISO: "2026-04-25T14:30:00",
  },
  {
    id: "notif_002",
    title: "New tenant signup",
    message: "Calabar Kitchen just signed up for the Starter plan. They are currently in the setup phase.",
    category: "tenant", priority: "success", read: false,
    actionLabel: "View Tenant", actionHref: "/dashboard/tenants/12",
    tenantId: "12", tenantName: "Calabar Kitchen",
    timestamp: "30 mins ago", timestampISO: "2026-04-25T14:05:00",
  },
  {
    id: "notif_003",
    title: "Unusual login detected",
    message: "Adewale Okonkwo logged in from a new IP address (197.210.45.89) in Kano, Nigeria. Previous logins were from Lagos.",
    category: "security", priority: "warning", read: false,
    actionLabel: "View Login Activity", actionHref: "/dashboard/audit-logs?search=197.210.45.89",
    tenantId: null, tenantName: null,
    timestamp: "1 hr ago", timestampISO: "2026-04-25T13:35:00",
  },
  {
    id: "notif_004",
    title: "High order volume alert",
    message: "Suya Republic has received 89 orders in the last hour, which is 3x their average. No issues detected.",
    category: "order", priority: "info", read: false,
    actionLabel: "View Orders", actionHref: "/dashboard/orders",
    tenantId: "2", tenantName: "Suya Republic",
    timestamp: "1.5 hrs ago", timestampISO: "2026-04-25T13:05:00",
  },
  {
    id: "notif_005",
    title: "Trial ending soon",
    message: "Jollof Kitchen's trial ends on May 4, 2026. They haven't upgraded yet. Consider reaching out.",
    category: "subscription", priority: "warning", read: false,
    actionLabel: "View Subscription", actionHref: "/dashboard/subscriptions/sub_3",
    tenantId: "3", tenantName: "Jollof Kitchen",
    timestamp: "2 hrs ago", timestampISO: "2026-04-25T12:35:00",
  },
  {
    id: "notif_006",
    title: "Refund processed",
    message: "Refund of ₦12,000 has been processed for Tunde Bakare (Order #3201) at Suya Republic.",
    category: "billing", priority: "success", read: true,
    actionLabel: "View Transaction", actionHref: "/dashboard/transactions/txn_003",
    tenantId: "2", tenantName: "Suya Republic",
    timestamp: "3 hrs ago", timestampISO: "2026-04-25T11:35:00",
  },
  {
    id: "notif_007",
    title: "New partnership inquiry",
    message: "QuickDeliver Nigeria has submitted a partnership inquiry about delivery integration.",
    category: "system", priority: "info", read: true,
    actionLabel: "View Inquiry", actionHref: "/dashboard/inquiries/inq_004",
    tenantId: null, tenantName: null,
    timestamp: "4 hrs ago", timestampISO: "2026-04-25T10:35:00",
  },
  {
    id: "notif_008",
    title: "Tenant suspended",
    message: "Amala Zone has been automatically suspended due to 3 consecutive failed payment attempts.",
    category: "tenant", priority: "critical", read: true,
    actionLabel: "View Tenant", actionHref: "/dashboard/tenants/5",
    tenantId: "5", tenantName: "Amala Zone",
    timestamp: "6 hrs ago", timestampISO: "2026-04-25T08:35:00",
  },
  {
    id: "notif_009",
    title: "New user invited",
    message: "Aisha Mohammed has been invited as Manager at The Food Court. Invitation is pending acceptance.",
    category: "user", priority: "info", read: true,
    actionLabel: "View User", actionHref: "/dashboard/users/10",
    tenantId: "10", tenantName: "The Food Court",
    timestamp: "Yesterday", timestampISO: "2026-04-24T15:00:00",
  },
  {
    id: "notif_010",
    title: "Subscription upgraded",
    message: "Mama Put Express upgraded from Starter to Growth plan. New monthly fee: ₦15,000.",
    category: "subscription", priority: "success", read: true,
    actionLabel: "View Subscription", actionHref: "/dashboard/subscriptions/sub_1",
    tenantId: "1", tenantName: "Mama Put Express",
    timestamp: "Yesterday", timestampISO: "2026-04-24T12:00:00",
  },
  {
    id: "notif_011",
    title: "System maintenance scheduled",
    message: "Scheduled maintenance on April 30, 2026 from 2:00 AM to 4:00 AM WAT. Expect brief downtime.",
    category: "system", priority: "warning", read: true,
    actionLabel: null, actionHref: null,
    tenantId: null, tenantName: null,
    timestamp: "Yesterday", timestampISO: "2026-04-24T10:00:00",
  },
  {
    id: "notif_012",
    title: "Product stock alert",
    message: "Suya Wrap at Suya Republic is critically low (2 remaining, threshold: 10).",
    category: "order", priority: "warning", read: true,
    actionLabel: "View Product", actionHref: "/dashboard/products/prod_013",
    tenantId: "2", tenantName: "Suya Republic",
    timestamp: "2 days ago", timestampISO: "2026-04-23T16:00:00",
  },
  {
    id: "notif_013",
    title: "Multiple failed login attempts",
    message: "5 failed login attempts detected for chioma@mamaput.com from IP 41.58.90.100 in the last 10 minutes.",
    category: "security", priority: "critical", read: true,
    actionLabel: "View Login Attempts", actionHref: "/dashboard/audit-logs?search=41.58.90.100",
    tenantId: "1", tenantName: "Mama Put Express",
    timestamp: "2 days ago", timestampISO: "2026-04-23T14:00:00",
  },
  {
    id: "notif_014",
    title: "Monthly report ready",
    message: "March 2026 platform report is ready for review. Revenue up 12.4% from February.",
    category: "system", priority: "info", read: true,
    actionLabel: "View Analytics", actionHref: "/dashboard/analytics",
    tenantId: null, tenantName: null,
    timestamp: "3 days ago", timestampISO: "2026-04-22T09:00:00",
  },
  {
    id: "notif_015",
    title: "New feature request",
    message: "Kemi Williams (The Food Court) requested bulk menu import via CSV. Added to product roadmap.",
    category: "system", priority: "info", read: true,
    actionLabel: "View Inquiry", actionHref: "/dashboard/inquiries/inq_006",
    tenantId: "10", tenantName: "The Food Court",
    timestamp: "3 days ago", timestampISO: "2026-04-22T08:00:00",
  },
];