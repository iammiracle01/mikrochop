"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CampaignDetailPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center py-32 text-sidebar-foreground/40">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sidebar-accent/50 mb-4">
        <Megaphone className="h-8 w-8 text-sidebar-foreground/30" />
      </div>
      <p className="text-base font-medium text-sidebar-foreground/60">Campaign not available</p>
      <p className="text-sm mt-1">Campaign management is not yet implemented.</p>
      <Button variant="outline" onClick={() => router.back()} className="mt-6 gap-2 rounded-xl border-border/60">
        <ArrowLeft className="h-3.5 w-3.5" /> Go back
      </Button>
    </div>
  );
}
