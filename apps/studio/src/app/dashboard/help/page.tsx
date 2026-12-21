"use client";
import { useState } from "react";
import {
  HelpCircle,
  Search,
  X,
  BookOpen,
  MessageSquare,
  Video,
  FileText,
  ExternalLink,
  ChevronDown,
  Mail,
  Phone,
  Zap,
  ShieldCheck,
  CreditCard,
  Building2,
  ShoppingCart,
  Users,
  Package,
  Settings,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const faqCategories = [
  {
    id: "getting-started",
    label: "Getting Started",
    icon: Zap,
    color: "bg-action/10 text-action",
    faqs: [
      { q: "How do I create a new tenant?", a: "Navigate to Tenants > Add Tenant. Fill in the restaurant details, choose a subscription plan, and the tenant will be created with a unique subdomain. The owner will receive an email to set up their account." },
      { q: "How do I invite team members?", a: "Go to Users > Add User. Enter the team member's details, assign their role (Admin, Support Agent, Finance Manager, etc.), and they'll receive an email invitation to join the platform." },
      { q: "What are the different subscription tiers?", a: "MikroChop offers four tiers: Free (limited features), Starter (₦5,000/mo), Growth (₦15,000/mo), and Enterprise (₦50,000/mo). Each tier has different limits on products, members, and orders. You can compare plans in the Subscriptions page." },
      { q: "How does the trial period work?", a: "New tenants get a 14-day free trial of the Growth plan. During the trial, they have full access to Growth features. If they don't upgrade before the trial ends, they're automatically downgraded to the Free plan." },
    ],
  },
  {
    id: "tenants",
    label: "Tenant Management",
    icon: Building2,
    color: "bg-premium/10 text-premium",
    faqs: [
      { q: "How do I suspend a tenant?", a: "Go to the tenant's detail page and click 'Suspend Tenant' in the Quick Actions panel. You can also suspend from the tenant table via the dropdown menu. Suspended tenants cannot process orders but their data is preserved." },
      { q: "Can I impersonate a tenant owner?", a: "Yes. On the tenant detail page, click 'Impersonate'. This logs you into the tenant's dashboard as if you were the owner. All actions are logged in the audit trail. Click 'Exit Impersonation' to return to the admin dashboard." },
      { q: "How do I change a tenant's subscription plan?", a: "Go to Subscriptions, find the tenant, and click 'Change Plan'. You can upgrade or downgrade. If proration is enabled in settings, charges will be adjusted automatically." },
    ],
  },
  {
    id: "orders",
    label: "Orders & Payments",
    icon: ShoppingCart,
    color: "bg-growth/10 text-growth",
    faqs: [
      { q: "How do I process a refund?", a: "Navigate to the order detail page, then click the dropdown menu and select 'Cancel Order'. If the payment was already processed, a refund will be initiated automatically through the payment provider. Refunds typically take 3-5 business days." },
      { q: "Why is a payment showing as failed?", a: "Failed payments usually occur due to insufficient funds, expired cards, or payment provider issues. Check the transaction detail page for the specific error code from Paystack. You can also check the audit logs for webhook delivery failures." },
      { q: "How do payouts work?", a: "Tenant payouts are processed automatically. Order payments are collected by MikroChop, and after deducting the platform fee, the remaining amount is transferred to the tenant's bank account. Payout frequency can be configured per tenant." },
    ],
  },
  {
    id: "products",
    label: "Products & Inventory",
    icon: Package,
    color: "bg-warning/10 text-warning",
    faqs: [
      { q: "How does stock tracking work?", a: "Products can be set to 'Unlimited' or 'Tracked' stock. For tracked products, stock decreases with each order. When stock falls below the low stock threshold, an alert is generated. Out-of-stock products are automatically hidden from the menu." },
      { q: "Can tenants import products in bulk?", a: "Yes. Tenants can import products via CSV upload from their dashboard under Products > Import. The CSV should include product name, price, category, and description. This feature is available on Growth and Enterprise plans." },
    ],
  },
  {
    id: "security",
    label: "Security & Access",
    icon: ShieldCheck,
    color: "bg-info/10 text-info",
    faqs: [
      { q: "How do I manage admin permissions?", a: "Go to Roles & Access to view and modify roles. Each role has a set of permissions that control what the user can see and do. System roles (Super Admin, Admin, Viewer) cannot be deleted but can be modified." },
      { q: "What happens when someone fails login multiple times?", a: "After the configured number of failed attempts (default: 5), the account is temporarily locked. An alert is sent to the admin team. The lockout period is 15 minutes by default, configurable in Security settings." },
      { q: "How do I enable two-factor authentication?", a: "Go to Settings > Security and toggle on 'Two-Factor Authentication'. This will require all admin users to set up 2FA on their next login. Currently supports authenticator apps (Google Authenticator, Authy)." },
    ],
  },
  {
    id: "billing",
    label: "Billing & Finance",
    icon: CreditCard,
    color: "bg-critical/10 text-critical",
    faqs: [
      { q: "How is MikroChop revenue generated?", a: "MikroChop earns revenue from two sources: (1) Monthly subscription fees from tenants based on their plan tier, and (2) Platform processing fees on each transaction. Both are tracked in the Transactions page under 'subscription' and 'fee' types." },
      { q: "How do I generate receipts for tenants?", a: "Receipts are generated automatically when an order is completed. Tenants can download receipts from their dashboard. As an admin, you can view all receipts in the Receipts page under each tenant's detail view." },
      { q: "What happens when a payment fails?", a: "When a subscription payment fails: Day 1 — notification sent to tenant. Day 3 — second attempt + warning email. Day 7 — account suspended (configurable in Settings > Billing). The admin team is notified at each stage." },
    ],
  },
];

const resources = [
  {
    title: "API Documentation",
    description: "Complete REST API reference for integrations",
    icon: FileText,
    href: "#",
    badge: "v2.4",
  },
  {
    title: "Platform Guide",
    description: "Comprehensive admin dashboard user guide",
    icon: BookOpen,
    href: "#",
    badge: null,
  },
  {
    title: "Video Tutorials",
    description: "Step-by-step video walkthroughs",
    icon: Video,
    href: "#",
    badge: "12 videos",
  },
  {
    title: "Changelog",
    description: "Latest features, fixes, and improvements",
    icon: Zap,
    href: "#",
    badge: "Apr 2026",
  },
];

const shortcuts = [
  { label: "Create Tenant", href: "/dashboard/tenants/new", icon: Building2 },
  { label: "Add User", href: "/dashboard/users/new", icon: Users },
  { label: "View Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Audit Logs", href: "/dashboard/audit-logs", icon: Settings },
  { label: "Support Tickets", href: "/dashboard/support", icon: MessageSquare },
  { label: "Platform Settings", href: "/dashboard/settings", icon: Settings },
];

export default function HelpPage() {
  const [search, setSearch] = useState("");
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const allFaqs = faqCategories.flatMap((cat) =>
    cat.faqs.map((faq) => ({ ...faq, categoryId: cat.id, categoryLabel: cat.label }))
  );

  const filteredFaqs = search
    ? allFaqs.filter((faq) =>
        faq.q.toLowerCase().includes(search.toLowerCase()) ||
        faq.a.toLowerCase().includes(search.toLowerCase())
      )
    : activeCategory
    ? allFaqs.filter((faq) => faq.categoryId === activeCategory)
    : [];

  const showingSearch = search.length > 0;
  const showingCategory = !showingSearch && activeCategory !== null;

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <HelpCircle className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Help Center</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Find answers, learn the platform, and get support.
        </p>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-border/60 bg-card p-6">
        <div className="max-w-xl mx-auto text-center space-y-4">
          <h2 className="text-lg font-bold font-display text-sidebar-foreground">How can we help?</h2>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-sidebar-foreground/40" />
            <input
              type="text"
              placeholder="Search for answers..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); if (e.target.value) setActiveCategory(null); }}
              className="h-12 w-full rounded-xl border border-border/60 bg-background pl-11 pr-11 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {showingSearch && (
            <p className="text-xs text-sidebar-foreground/40">{filteredFaqs.length} result{filteredFaqs.length !== 1 ? "s" : ""} found</p>
          )}
        </div>
      </div>

      {/* Search results */}
      {showingSearch && (
        <div className="space-y-2">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-12 text-sidebar-foreground/30">
              <HelpCircle className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
              <p className="text-sm font-medium">No results found</p>
              <p className="text-xs mt-1">Try different keywords or browse categories below.</p>
            </div>
          ) : (
            filteredFaqs.map((faq, i) => {
              const key = `search-${i}`;
              const isExpanded = expandedFaq === key;
              return (
                <button key={key} onClick={() => setExpandedFaq(isExpanded ? null : key)}
                  className="w-full text-left rounded-xl border border-border/60 bg-card overflow-hidden transition-all hover:border-sidebar-foreground/20">
                  <div className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/40">{faq.categoryLabel}</span>
                      </div>
                      <p className="text-sm font-medium text-sidebar-foreground">{faq.q}</p>
                      {isExpanded && (
                        <p className="text-xs text-sidebar-foreground/60 leading-relaxed mt-2">{faq.a}</p>
                      )}
                    </div>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-sidebar-foreground/30 mt-0.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Category results */}
      {showingCategory && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <button onClick={() => setActiveCategory(null)} className="text-xs text-action hover:text-action/80 underline">← All categories</button>
            <span className="text-xs text-sidebar-foreground/40">{faqCategories.find((c) => c.id === activeCategory)?.label}</span>
          </div>
          {filteredFaqs.map((faq, i) => {
            const key = `cat-${i}`;
            const isExpanded = expandedFaq === key;
            return (
              <button key={key} onClick={() => setExpandedFaq(isExpanded ? null : key)}
                className="w-full text-left rounded-xl border border-border/60 bg-card overflow-hidden transition-all hover:border-sidebar-foreground/20">
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-sidebar-foreground">{faq.q}</p>
                    {isExpanded && (
                      <p className="text-xs text-sidebar-foreground/60 leading-relaxed mt-2">{faq.a}</p>
                    )}
                  </div>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-sidebar-foreground/30 mt-0.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Default view — categories + resources */}
      {!showingSearch && !showingCategory && (
        <>
          {/* FAQ categories */}
          <div>
            <h2 className="text-sm font-semibold text-sidebar-foreground mb-3">Browse by Topic</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {faqCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { setActiveCategory(cat.id); setExpandedFaq(null); }}
                    className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-4 transition-all hover:border-sidebar-foreground/20 hover:shadow-sm group text-left"
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.color}`}>
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-sidebar-foreground group-hover:text-action transition-colors">{cat.label}</p>
                      <p className="text-xs text-sidebar-foreground/40">{cat.faqs.length} articles</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resources */}
          <div>
            <h2 className="text-sm font-semibold text-sidebar-foreground mb-3">Resources</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {resources.map((res) => {
                const Icon = res.icon;
                return (
                  <a key={res.title} href={res.href}
                    className="flex items-center justify-between rounded-2xl border border-border/60 bg-card p-4 transition-all hover:border-sidebar-foreground/20 hover:shadow-sm group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-accent/50">
                        <Icon className="h-4.5 w-4.5 text-sidebar-foreground/50" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-sidebar-foreground group-hover:text-action transition-colors">{res.title}</p>
                        <p className="text-xs text-sidebar-foreground/40">{res.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {res.badge && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/40">{res.badge}</span>
                      )}
                      <ExternalLink className="h-3.5 w-3.5 text-sidebar-foreground/30 group-hover:text-action transition-colors" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h2 className="text-sm font-semibold text-sidebar-foreground mb-3">Quick Links</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {shortcuts.map((sc) => {
                const Icon = sc.icon;
                return (
                  <a key={sc.label} href={sc.href}
                    className="flex flex-col items-center gap-2 rounded-xl border border-border/60 bg-card p-3 transition-all hover:border-sidebar-foreground/20 hover:shadow-sm group text-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-accent/50">
                      <Icon className="h-4 w-4 text-sidebar-foreground/50 group-hover:text-action transition-colors" />
                    </div>
                    <span className="text-xs font-medium text-sidebar-foreground/60 group-hover:text-sidebar-foreground transition-colors">{sc.label}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Contact support */}
          <div className="rounded-2xl border border-action/20 bg-action/5 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-sidebar-foreground">Still need help?</h2>
                <p className="text-xs text-sidebar-foreground/50">Our support team is available 24/7 to assist you.</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-4 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                  <Mail className="h-3.5 w-3.5" /> Email Us
                </Button>
                <Button className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 h-9 px-4 text-sm">
                  <MessageSquare className="h-3.5 w-3.5" /> Open Ticket
                </Button>
              </div>
            </div>
          </div>

          {/* Contact info */}
          <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border/60">
              <div className="p-5 flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-action/10">
                  <Mail className="h-4 w-4 text-action" />
                </div>
                <div>
                  <p className="text-xs text-sidebar-foreground/50">Email</p>
                  <p className="text-sm font-medium text-sidebar-foreground">support@mikrochop.com</p>
                </div>
              </div>
              <div className="p-5 flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-premium/10">
                  <Phone className="h-4 w-4 text-premium" />
                </div>
                <div>
                  <p className="text-xs text-sidebar-foreground/50">Phone</p>
                  <p className="text-sm font-medium text-sidebar-foreground">+234 800 MIKRO (64576)</p>
                </div>
              </div>
              <div className="p-5 flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-growth/10">
                  <MessageSquare className="h-4 w-4 text-growth" />
                </div>
                <div>
                  <p className="text-xs text-sidebar-foreground/50">Live Chat</p>
                  <p className="text-sm font-medium text-sidebar-foreground">Available 24/7</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}