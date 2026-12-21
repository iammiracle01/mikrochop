"use client";

import { useState, useMemo } from "react";
import {
  Megaphone, Plus, Search, X,
  Globe, Users, Pencil, Trash2, Eye, EyeOff,
  Calendar, AlertCircle,
} from "lucide-react";
import { Button }   from "@/components/ui/button";
import { Badge }    from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label }  from "@/components/ui/label";
import { Input }  from "@/components/ui/input";
import {
  useAnnouncements,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
} from "@/lib/hooks/use-platform";

// ── helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

const statusMeta: Record<string, { label: string; cls: string }> = {
  DRAFT:    { label: "Draft",     cls: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20" },
  ACTIVE:   { label: "Active",    cls: "bg-growth/10 text-growth border-growth/20" },
  ARCHIVED: { label: "Archived",  cls: "bg-sidebar-foreground/10 text-sidebar-foreground/40 border-sidebar-foreground/20" },
};

const targetMeta: Record<string, { label: string; icon: React.ElementType }> = {
  ALL:      { label: "All tenants",   icon: Globe },
  STARTER:  { label: "Starter",       icon: Users },
  GROWTH:   { label: "Growth",        icon: Users },
  PRO:      { label: "Pro",           icon: Users },
  ENTERPRISE:{ label: "Enterprise",   icon: Users },
};

const statusFilters = [
  { value: "all",      label: "All" },
  { value: "DRAFT",    label: "Draft" },
  { value: "ACTIVE",   label: "Active" },
  { value: "ARCHIVED", label: "Archived" },
];

const targetOptions = ["ALL", "STARTER", "GROWTH", "PRO", "ENTERPRISE"];

// ── compose dialog ────────────────────────────────────────────────────────────

interface ComposeDialogProps {
  open: boolean;
  onClose: () => void;
  initial?: any;
}

function ComposeDialog({ open, onClose, initial }: ComposeDialogProps) {
  const isEdit = !!initial;
  const createMut = useCreateAnnouncement();
  const updateMut = useUpdateAnnouncement();

  const [title,     setTitle]     = useState(initial?.title     ?? "");
  const [body,      setBody]      = useState(initial?.body      ?? "");
  const [status,    setStatus]    = useState(initial?.status    ?? "DRAFT");
  const [target,    setTarget]    = useState(initial?.target    ?? "ALL");
  const [expiresAt, setExpiresAt] = useState(initial?.expiresAt ? initial.expiresAt.slice(0, 10) : "");

  const isPending = createMut.isPending || updateMut.isPending;

  const handleSubmit = () => {
    if (!title.trim() || !body.trim()) return;
    const data = {
      title: title.trim(), body: body.trim(), status, target,
      ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
    };
    if (isEdit) {
      updateMut.mutate({ announcementId: initial.id, ...data }, { onSuccess: onClose });
    } else {
      createMut.mutate(data, { onSuccess: onClose });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-2xl border-border/60 bg-card">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-sidebar-foreground">
            {isEdit ? "Edit Announcement" : "New Announcement"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-sidebar-foreground/70">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title…"
              className="rounded-xl border-border/60 bg-background text-sm" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-sidebar-foreground/70">Message</Label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)}
              placeholder="Write the announcement body…" rows={5}
              className="w-full rounded-xl border border-border/60 bg-background px-3 py-2.5 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-sidebar-foreground/70">Status</Label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}
                className="w-full h-9 rounded-xl border border-border/60 bg-background px-3 text-sm text-sidebar-foreground outline-none focus:border-action/50">
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Publish now</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-sidebar-foreground/70">Audience</Label>
              <select value={target} onChange={(e) => setTarget(e.target.value)}
                className="w-full h-9 rounded-xl border border-border/60 bg-background px-3 text-sm text-sidebar-foreground outline-none focus:border-action/50">
                {targetOptions.map((t) => (
                  <option key={t} value={t}>{targetMeta[t]?.label ?? t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-sidebar-foreground/70">Expires (optional)</Label>
            <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)}
              className="rounded-xl border-border/60 bg-background text-sm" />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} className="rounded-xl border-border/60 h-9 px-4 text-sm">
            Cancel
          </Button>
          <Button disabled={!title.trim() || !body.trim() || isPending}
            onClick={handleSubmit}
            className="rounded-xl bg-action text-action-foreground hover:bg-action/90 h-9 px-4 text-sm">
            {isEdit ? "Save changes" : status === "ACTIVE" ? "Publish" : "Save draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function AnnouncementsPage() {
  const [search,       setSearch]       = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [compose,      setCompose]      = useState(false);
  const [editing,      setEditing]      = useState<any>(null);

  const { data, isLoading } = useAnnouncements(
    statusFilter !== "all" ? { status: statusFilter } : undefined,
  );
  const updateMut = useUpdateAnnouncement();
  const deleteMut = useDeleteAnnouncement();

  const announcements: any[] = useMemo(() => {
    const list = data?.data ?? [];
    if (!search) return list;
    const s = search.toLowerCase();
    return list.filter((a: any) =>
      a.title?.toLowerCase().includes(s) || a.body?.toLowerCase().includes(s),
    );
  }, [data, search]);

  const toggleStatus = (a: any) => {
    const next = a.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    updateMut.mutate({ announcementId: a.id, status: next });
  };

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Megaphone className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Announcements</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">Broadcast messages to tenant dashboards.</p>
        </div>
        <Button onClick={() => setCompose(true)}
          className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 h-9 px-4 text-sm w-fit">
          <Plus className="h-3.5 w-3.5" /> New Announcement
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input type="text" placeholder="Search announcements…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
          {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>}
        </div>

        <div className="flex items-center rounded-lg border border-border/60 bg-card p-0.5">
          {statusFilters.map((f) => (
            <button key={f.value} onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                statusFilter === f.value ? "bg-action text-action-foreground shadow-sm" : "text-sidebar-foreground/50 hover:text-sidebar-foreground"
              }`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl bg-sidebar-accent/30" />
          ))
        ) : announcements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
            <Megaphone className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
            <p className="text-sm font-medium">No announcements found</p>
            <Button onClick={() => setCompose(true)} variant="outline" size="sm"
              className="mt-4 gap-2 rounded-xl border-border/60 text-sm">
              <Plus className="h-3.5 w-3.5" /> Create one
            </Button>
          </div>
        ) : (
          announcements.map((a: any) => {
            const meta   = statusMeta[a.status] ?? statusMeta.DRAFT;
            const TgtIcon = (targetMeta[a.target ?? "ALL"] ?? targetMeta.ALL).icon;
            const isActive = a.status === "ACTIVE";
            const isExpired = a.expiresAt && new Date(a.expiresAt) < new Date();

            return (
              <div key={a.id} className={`rounded-2xl border bg-card transition-all ${
                isActive && !isExpired ? "border-action/20" : "border-border/60"
              }`}>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-sidebar-foreground truncate">{a.title}</p>
                        <Badge className={`rounded-full border text-[10px] px-2 py-0 ${meta.cls}`}>
                          {meta.label}
                        </Badge>
                        {isExpired && (
                          <Badge className="rounded-full border text-[10px] px-2 py-0 bg-critical/10 text-critical border-critical/20">
                            Expired
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-sidebar-foreground/60 line-clamp-2 leading-relaxed">{a.body}</p>
                      <div className="flex items-center gap-3 pt-0.5">
                        <div className="flex items-center gap-1 text-[11px] text-sidebar-foreground/40">
                          <TgtIcon className="h-3 w-3" />
                          {(targetMeta[a.target ?? "ALL"] ?? targetMeta.ALL).label}
                        </div>
                        {a.expiresAt && (
                          <div className="flex items-center gap-1 text-[11px] text-sidebar-foreground/40">
                            <Calendar className="h-3 w-3" />
                            Expires {fmtDate(a.expiresAt)}
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-[11px] text-sidebar-foreground/40">
                          <AlertCircle className="h-3 w-3" />
                          {fmtDate(a.createdAt)}
                        </div>
                      </div>
                    </div>

                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 shrink-0 focus-visible:ring-0">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator className="my-1 bg-border/60" />
                        <DropdownMenuItem onClick={() => setEditing(a)}
                          className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleStatus(a)} disabled={updateMut.isPending}
                          className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                          {isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {isActive ? "Archive" : "Publish"}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-border/60" />
                        <DropdownMenuItem onClick={() => deleteMut.mutate(a.id)} disabled={deleteMut.isPending}
                          className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Compose dialog */}
      {compose && <ComposeDialog open onClose={() => setCompose(false)} />}
      {editing  && <ComposeDialog open initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
