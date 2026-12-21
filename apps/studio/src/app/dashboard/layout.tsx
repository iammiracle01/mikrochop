// app/dashboard/layout.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter }           from "next/navigation";
import { TooltipProvider }     from "@/components/ui/tooltip";
import { Navbar }              from "./_components/navbar";
import { Sidebar }             from "./_components/sidebar";
import { useAuthCheck }        from "@/lib/hooks/use-auth";
import { useAuthStore }        from "@/lib/stores/auth-store";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router          = useRouter();
  const authStatus      = useAuthStore((s) => s.authStatus);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useAuthCheck();

  useEffect(() => {
    if (authStatus === "ready" && !isAuthenticated) {
      router.replace("/");
    }
  }, [authStatus, isAuthenticated, router]);

  if (authStatus !== "ready") {
    return (
      <div className="min-h-screen bg-sidebar flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-8 h-8 animate-spin text-action" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-sidebar-foreground/50">Loading console…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return <>{children}</>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AuthGuard>
      <TooltipProvider delayDuration={0}>
        <div className="min-h-screen bg-sidebar">
          <Sidebar
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            onToggle={() => setCollapsed(!collapsed)}
            onMobileClose={() => setMobileOpen(false)}
          />
          <Navbar
            collapsed={collapsed}
            onMobileOpen={() => setMobileOpen(true)}
          />

          <main
            className={`
              pt-16 min-h-screen
              transition-all duration-300
              pl-0
              ${collapsed ? "lg:pl-17" : "lg:pl-65"}
            `}
          >
            <div className="p-4 sm:p-6">{children}</div>
          </main>
        </div>
      </TooltipProvider>
    </AuthGuard>
  );
}