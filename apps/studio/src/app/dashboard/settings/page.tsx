"use client";
import { useState } from "react";
import {
  Settings,
  Globe,
  CreditCard,
  Mail,
  Bell,
  ShieldCheck,
  Palette,
  Database,
  Key,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

const inputClass = "h-10 w-full rounded-xl border border-border/60 bg-background px-3 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all";

const sections = [
  { id: "general", label: "General", icon: Settings },
  { id: "branding", label: "Branding", icon: Palette },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "email", label: "Email", icon: Mail },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "api", label: "API & Webhooks", icon: Key },
  { id: "database", label: "Database", icon: Database },
];

function Toggle({ enabled, onChange, label, description }: {
  enabled: boolean; onChange: (v: boolean) => void; label: string; description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-medium text-sidebar-foreground">{label}</p>
        <p className="text-xs text-sidebar-foreground/50">{description}</p>
      </div>
      <button onClick={() => onChange(!enabled)} className={`relative shrink-0 h-6 w-11 rounded-full transition-colors ${enabled ? "bg-action" : "bg-sidebar-foreground/20"}`}>
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-lg font-bold font-display text-sidebar-foreground">{title}</h2>
      <p className="text-xs text-sidebar-foreground/50 mt-0.5">{description}</p>
    </div>
  );
}

function SaveBar() {
  return (
    <div className="flex items-center justify-end gap-3 pt-4">
      <Button variant="outline" className="rounded-xl border-border/60 h-9 px-4 text-sm">Cancel</Button>
      <Button className="rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-9 px-5 text-sm">Save Changes</Button>
    </div>
  );
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("general");

  // General
  const [platformName, setPlatformName] = useState("MikroChop");
  const [platformUrl, setPlatformUrl] = useState("https://mikrochop.com");
  const [supportEmail, setSupportEmail] = useState("support@mikrochop.com");
  const [defaultCurrency, setDefaultCurrency] = useState("NGN");
  const [defaultTimezone, setDefaultTimezone] = useState("Africa/Lagos");
  const [defaultLocale, setDefaultLocale] = useState("en");

  // Billing
  const [trialDays, setTrialDays] = useState("14");
  const [autoSuspendDays, setAutoSuspendDays] = useState("7");
  const [enableAutoRenewal, setEnableAutoRenewal] = useState(true);
  const [enableProration, setEnableProration] = useState(true);
  const [gracePeriod, setGracePeriod] = useState("3");

  // Email;
  const [fromName, setFromName] = useState("MikroChop");
  const [fromEmail, setFromEmail] = useState("noreply@mikrochop.com");
  const [replyToEmail, setReplyToEmail] = useState("support@mikrochop.com");

  // Notifications
  const [enableEmailNotifs, setEnableEmailNotifs] = useState(true);
  const [enablePushNotifs, setEnablePushNotifs] = useState(true);
  const [enableSmsNotifs, setEnableSmsNotifs] = useState(false);
  const [notifyNewTenant, setNotifyNewTenant] = useState(true);
  const [notifyPaymentFailed, setNotifyPaymentFailed] = useState(true);
  const [notifyTrialEnding, setNotifyTrialEnding] = useState(true);
  const [notifyNewOrder, setNotifyNewOrder] = useState(false);
  const [notifyLowStock, setNotifyLowStock] = useState(true);

  // Security
  const [enforceStrongPasswords, setEnforceStrongPasswords] = useState(true);
  const [enableTwoFactor, setEnableTwoFactor] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState("24");
  const [maxLoginAttempts, setMaxLoginAttempts] = useState("5");
  const [enableIpWhitelist, setEnableIpWhitelist] = useState(false);
  const [enableAuditLog, setEnableAuditLog] = useState(true);

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <Settings className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Settings</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Configure platform settings, integrations, and preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Section nav */}
        <div className="lg:col-span-3">
          <div className="sticky top-6 rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="p-2 space-y-0.5">
              {sections.map((section) => {
                const Icon = section.icon;
                const active = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? "bg-action/10 text-action"
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{section.label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 ml-auto shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-9">
          {/* General */}
          {activeSection === "general" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="General Settings" description="Basic platform configuration and defaults." />

              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Platform Name</Label>
                    <input type="text" value={platformName} onChange={(e) => setPlatformName(e.target.value)} className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Platform URL</Label>
                    <input type="url" value={platformUrl} onChange={(e) => setPlatformUrl(e.target.value)} className={inputClass} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Support Email</Label>
                  <input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className={`${inputClass} sm:max-w-sm`} />
                </div>

                <Separator className="bg-border/60" />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Default Currency</Label>
                    <input type="text" value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)} className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Default Timezone</Label>
                    <input type="text" value={defaultTimezone} onChange={(e) => setDefaultTimezone(e.target.value)} className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Default Locale</Label>
                    <input type="text" value={defaultLocale} onChange={(e) => setDefaultLocale(e.target.value)} className={inputClass} />
                  </div>
                </div>

                <SaveBar />
              </div>
            </div>
          )}

          {/* Branding */}
          {activeSection === "branding" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="Branding" description="Customize the look and feel of the platform." />

              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Platform Logo</Label>
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-border/60 bg-sidebar-accent/20 cursor-pointer hover:border-action/40 transition-colors">
                      <span className="text-xs text-sidebar-foreground/30">Upload</span>
                    </div>
                    <p className="text-[11px] text-sidebar-foreground/40">256×256px, PNG or SVG</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Favicon</Label>
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-border/60 bg-sidebar-accent/20 cursor-pointer hover:border-action/40 transition-colors">
                      <span className="text-xs text-sidebar-foreground/30">Upload</span>
                    </div>
                    <p className="text-[11px] text-sidebar-foreground/40">32×32px, ICO or PNG</p>
                  </div>
                </div>

                <Separator className="bg-border/60" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Primary Color</Label>
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-10 rounded-lg bg-action border border-border/60 shrink-0" />
                      <input type="text" value="#22c55e" className={inputClass} readOnly />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Accent Color</Label>
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-10 rounded-lg bg-premium border border-border/60 shrink-0" />
                      <input type="text" value="#a855f7" className={inputClass} readOnly />
                    </div>
                  </div>
                </div>

                <SaveBar />
              </div>
            </div>
          )}

          {/* Billing */}
          {activeSection === "billing" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="Billing & Subscriptions" description="Configure payment processing, trial periods, and subscription behavior." />

              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Payment Provider</Label>
                    <div className="flex items-center gap-2">
                      <input type="text" value="Paystack" className={inputClass} readOnly />
                      <Badge className="rounded-full border-0 text-[10px] bg-growth/10 text-growth shrink-0">Connected</Badge>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Webhook URL</Label>
                    <input type="text" value="https://mikrochop.com/api/webhooks/paystack" className={inputClass} readOnly />
                  </div>
                </div>

                <Separator className="bg-border/60" />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Trial Period (days)</Label>
                    <input type="number" value={trialDays} onChange={(e) => setTrialDays(e.target.value)} className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Auto-Suspend After (days)</Label>
                    <input type="number" value={autoSuspendDays} onChange={(e) => setAutoSuspendDays(e.target.value)} className={inputClass} />
                    <p className="text-[11px] text-sidebar-foreground/40">Days after failed payment before suspension</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Grace Period (days)</Label>
                    <input type="number" value={gracePeriod} onChange={(e) => setGracePeriod(e.target.value)} className={inputClass} />
                  </div>
                </div>

                <Separator className="bg-border/60" />

                <div className="space-y-1 divide-y divide-border/40">
                  <Toggle enabled={enableAutoRenewal} onChange={setEnableAutoRenewal} label="Auto-Renewal" description="Automatically renew subscriptions at the end of each billing period." />
                  <Toggle enabled={enableProration} onChange={setEnableProration} label="Proration" description="Prorate charges when tenants upgrade or downgrade mid-cycle." />
                </div>

                <SaveBar />
              </div>
            </div>
          )}

          {/* Email */}
          {activeSection === "email" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="Email Configuration" description="Configure email sending and templates." />

              <div className="space-y-5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Email Provider</Label>
                  <div className="flex items-center gap-2 sm:max-w-sm">
                    <input type="text" value="SendGrid" className={inputClass} readOnly />
                    <Badge className="rounded-full border-0 text-[10px] bg-growth/10 text-growth shrink-0">Connected</Badge>
                  </div>
                </div>

                <Separator className="bg-border/60" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">From Name</Label>
                    <input type="text" value={fromName} onChange={(e) => setFromName(e.target.value)} className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">From Email</Label>
                    <input type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} className={inputClass} />
                  </div>
                </div>

                <div className="space-y-1.5 sm:max-w-sm">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Reply-To Email</Label>
                  <input type="email" value={replyToEmail} onChange={(e) => setReplyToEmail(e.target.value)} className={inputClass} />
                </div>

                <Separator className="bg-border/60" />

                <div>
                  <h3 className="text-sm font-semibold text-sidebar-foreground mb-3">Email Templates</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      "Welcome Email", "Order Confirmation", "Payment Receipt", "Subscription Renewed",
                      "Trial Ending Reminder", "Account Suspended", "Password Reset", "Invitation",
                    ].map((template) => (
                      <div key={template} className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2.5">
                        <span className="text-xs text-sidebar-foreground/70">{template}</span>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-action hover:text-action/80">Edit</Button>
                      </div>
                    ))}
                  </div>
                </div>

                <SaveBar />
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeSection === "notifications" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="Notification Settings" description="Configure when and how notifications are sent." />

              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-sidebar-foreground mb-1">Channels</h3>
                  <div className="divide-y divide-border/40">
                    <Toggle enabled={enableEmailNotifs} onChange={setEnableEmailNotifs} label="Email Notifications" description="Send notifications via email." />
                    <Toggle enabled={enablePushNotifs} onChange={setEnablePushNotifs} label="Push Notifications" description="Send browser push notifications." />
                    <Toggle enabled={enableSmsNotifs} onChange={setEnableSmsNotifs} label="SMS Notifications" description="Send notifications via SMS (additional charges may apply)." />
                  </div>
                </div>

                <Separator className="bg-border/60" />

                <div>
                  <h3 className="text-sm font-semibold text-sidebar-foreground mb-1">Admin Alerts</h3>
                  <div className="divide-y divide-border/40">
                    <Toggle enabled={notifyNewTenant} onChange={setNotifyNewTenant} label="New Tenant Signup" description="Get notified when a new tenant registers." />
                    <Toggle enabled={notifyPaymentFailed} onChange={setNotifyPaymentFailed} label="Payment Failed" description="Get notified when a subscription payment fails." />
                    <Toggle enabled={notifyTrialEnding} onChange={setNotifyTrialEnding} label="Trial Ending" description="Get notified 3 days before a tenant's trial expires." />
                    <Toggle enabled={notifyNewOrder} onChange={setNotifyNewOrder} label="New Orders" description="Get notified for every new order (high volume)." />
                    <Toggle enabled={notifyLowStock} onChange={setNotifyLowStock} label="Low Stock Alerts" description="Get notified when products fall below stock threshold." />
                  </div>
                </div>

                <SaveBar />
              </div>
            </div>
          )}

          {/* Security */}
          {activeSection === "security" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="Security" description="Configure authentication, session, and security policies." />

              <div className="space-y-5">
                <div className="divide-y divide-border/40">
                  <Toggle enabled={enforceStrongPasswords} onChange={setEnforceStrongPasswords} label="Enforce Strong Passwords" description="Require minimum 8 characters, uppercase, lowercase, number, and special character." />
                  <Toggle enabled={enableTwoFactor} onChange={setEnableTwoFactor} label="Two-Factor Authentication" description="Require 2FA for all admin accounts." />
                  <Toggle enabled={enableIpWhitelist} onChange={setEnableIpWhitelist} label="IP Whitelist" description="Only allow admin access from whitelisted IP addresses." />
                  <Toggle enabled={enableAuditLog} onChange={setEnableAuditLog} label="Audit Logging" description="Log all admin actions for security compliance." />
                </div>

                <Separator className="bg-border/60" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Session Timeout (hours)</Label>
                    <input type="number" value={sessionTimeout} onChange={(e) => setSessionTimeout(e.target.value)} className={inputClass} />
                    <p className="text-[11px] text-sidebar-foreground/40">Auto-logout after inactivity</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Max Login Attempts</Label>
                    <input type="number" value={maxLoginAttempts} onChange={(e) => setMaxLoginAttempts(e.target.value)} className={inputClass} />
                    <p className="text-[11px] text-sidebar-foreground/40">Lock account after this many failed attempts</p>
                  </div>
                </div>

                <SaveBar />
              </div>
            </div>
          )}

          {/* API */}
          {activeSection === "api" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-border/60 bg-card p-6">
                <SectionHeader title="API Keys" description="Manage API keys for platform integrations." />

                <div className="space-y-4">
                  {[
                    { name: "Production API Key", key: "mk_live_••••••••••••••••abcd", created: "Jan 2026", lastUsed: "Today" },
                    { name: "Test API Key", key: "mk_test_••••••••••••••••efgh", created: "Jan 2026", lastUsed: "Yesterday" },
                  ].map((apiKey) => (
                    <div key={apiKey.name} className="flex items-center justify-between rounded-xl border border-border/60 p-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-medium text-sidebar-foreground">{apiKey.name}</p>
                        <p className="text-xs font-mono text-sidebar-foreground/50">{apiKey.key}</p>
                        <div className="flex items-center gap-3 text-[11px] text-sidebar-foreground/40">
                          <span>Created {apiKey.created}</span>
                          <span>·</span>
                          <span>Last used {apiKey.lastUsed}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button variant="outline" size="sm" className="rounded-lg border-border/60 h-8 px-2.5 text-xs">Reveal</Button>
                        <Button variant="outline" size="sm" className="rounded-lg border-critical/30 text-critical hover:bg-critical/10 h-8 px-2.5 text-xs">Revoke</Button>
                      </div>
                    </div>
                  ))}

                  <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-4 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                    <Key className="h-3.5 w-3.5" /> Generate New Key
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl border border-border/60 bg-card p-6">
                <SectionHeader title="Webhooks" description="Configure webhook endpoints for real-time event notifications." />

                <div className="space-y-4">
                  {[
                    { url: "https://mikrochop.com/api/webhooks/paystack", events: "payment.*", status: "active" },
                    { url: "https://analytics.mikrochop.com/events", events: "order.*, tenant.*", status: "active" },
                  ].map((wh, i) => (
                    <div key={i} className="flex items-center justify-between rounded-xl border border-border/60 p-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-mono text-sidebar-foreground/70 truncate">{wh.url}</p>
                        <p className="text-[11px] text-sidebar-foreground/40">Events: {wh.events}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge className="rounded-full border-0 text-[10px] bg-growth/10 text-growth">Active</Badge>
                        <Button variant="outline" size="sm" className="rounded-lg border-border/60 h-8 px-2.5 text-xs">Edit</Button>
                      </div>
                    </div>
                  ))}

                  <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-4 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                    <Globe className="h-3.5 w-3.5" /> Add Webhook
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Database */}
          {activeSection === "database" && (
            <div className="rounded-2xl border border-border/60 bg-card p-6">
              <SectionHeader title="Database" description="Database connection details and maintenance tools." />

              <div className="space-y-5">
                <div className="rounded-xl bg-sidebar-accent/30 p-4 space-y-3">
                  {[
                    { label: "Provider", value: "PostgreSQL (Neon)" },
                    { label: "Region", value: "us-east-1" },
                    { label: "Database", value: "mikrochop_production" },
                    { label: "Connection Pool", value: "20 / 50 connections" },
                    { label: "Size", value: "2.4 GB" },
                    { label: "Tables", value: "32 tables" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                      <span className="text-xs font-medium text-sidebar-foreground/80 font-mono">{item.value}</span>
                    </div>
                  ))}
                </div>

                <Separator className="bg-border/60" />

                <div>
                  <h3 className="text-sm font-semibold text-sidebar-foreground mb-3">Maintenance</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button variant="outline" className="justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                      <Database className="h-4 w-4" /> Run Migrations
                    </Button>
                    <Button variant="outline" className="justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                      <Database className="h-4 w-4" /> Seed Database
                    </Button>
                    <Button variant="outline" className="justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                      <Database className="h-4 w-4" /> Clear Cache
                    </Button>
                    <Button variant="outline" className="justify-start gap-2.5 rounded-xl border-warning/30 h-10 text-sm text-warning hover:bg-warning/10">
                      <Database className="h-4 w-4" /> Reset Database
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}