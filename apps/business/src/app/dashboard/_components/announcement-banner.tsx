"use client";

import { useState } from "react";
import { Megaphone, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useAnnouncements, useMarkAnnouncementRead } from "@/lib/hooks/use-dashboard";

export function AnnouncementBanner() {
  const { data }  = useAnnouncements();
  const markRead  = useMarkAnnouncementRead();
  const [idx, setIdx] = useState(0);

  const announcements: any[] = Array.isArray(data) ? data : (data as any)?.data ?? [];
  if (!announcements.length) return null;

  const current = announcements[idx];
  if (!current) return null;

  const dismiss = () => {
    markRead.mutate(current.id);
    // Move to next or close if last
    if (idx >= announcements.length - 1) setIdx(0);
  };

  return (
    <div className="relative flex items-center gap-3 px-4 py-2.5 bg-action/10 border-b border-action/20 text-action">
      <Megaphone className="h-3.5 w-3.5 shrink-0" />

      <div className="flex-1 min-w-0">
        <span className="text-xs font-semibold mr-2">{current.title}</span>
        <span className="text-xs opacity-80 line-clamp-1">{current.body}</span>
      </div>

      {announcements.length > 1 && (
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="h-5 w-5 flex items-center justify-center rounded hover:bg-action/20 disabled:opacity-30 transition-colors">
            <ChevronLeft className="h-3 w-3" />
          </button>
          <span className="text-[10px] opacity-60">{idx + 1}/{announcements.length}</span>
          <button onClick={() => setIdx((i) => Math.min(announcements.length - 1, i + 1))}
            disabled={idx === announcements.length - 1}
            className="h-5 w-5 flex items-center justify-center rounded hover:bg-action/20 disabled:opacity-30 transition-colors">
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      )}

      <button onClick={dismiss}
        className="h-5 w-5 flex items-center justify-center rounded hover:bg-action/20 transition-colors shrink-0"
        aria-label="Dismiss">
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
