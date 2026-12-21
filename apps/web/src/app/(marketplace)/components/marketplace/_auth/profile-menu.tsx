"use client"

import Link from "next/link"
import {
  ChevronDown,
  Heart,
  LogIn,
  LogOut,
  Receipt,
  Settings,
  User as UserIcon,
} from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useAuth } from "./auth-context"
import { useAuthHasHydrated, useIsSignedIn } from "@/lib/stores/auth-store"

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0 || parts[0] === "") return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function ProfileMenu() {
  const { user, signOut, setSignInDialogOpen } = useAuth()
  const hasHydrated = useAuthHasHydrated()
  const isSignedIn  = useIsSignedIn()

  // Render nothing until Zustand rehydrates — prevents "Sign in" flash for
  // already-authenticated users whose token lives in localStorage.
  if (!hasHydrated) return null

  if (!isSignedIn) {
    return (
      <button
        type="button"
        onClick={() => setSignInDialogOpen(true)}
        suppressHydrationWarning
        className={cn(
          "inline-flex items-center gap-1.5 h-8 px-3 rounded-full",
          "bg-primary text-primary-foreground text-[12.5px] font-semibold",
          "shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]",
          "hover:shadow-[0_3px_8px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.12)]",
          "transition-all duration-150 active:scale-95"
        )}
      >
        <LogIn size={13} strokeWidth={2.5} />
        Sign in
      </button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "group inline-flex items-center gap-1.5 rounded-full pl-1 pr-2 py-1",
            "ring-1 ring-inset ring-border/60 bg-secondary hover:bg-secondary/70 hover:ring-foreground/15",
            "transition-all duration-150"
          )}
          aria-label="Open profile menu"
        >
          <Avatar className="h-7 w-7 ring-1 ring-foreground/5">
            <AvatarFallback className="bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
              {getInitials(user!.name)}
            </AvatarFallback>
          </Avatar>
          <ChevronDown
            size={12}
            strokeWidth={2.5}
            className="text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-64 p-1.5 rounded-xl shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18),0_4px_12px_-6px_rgba(0,0,0,0.08)]"
      >
        {/* User card */}
        <DropdownMenuLabel className="flex items-center gap-2.5 px-2 py-2 font-normal">
          <Avatar className="h-9 w-9 ring-1 ring-foreground/5">
            <AvatarFallback className="bg-primary text-primary-foreground text-[11px] font-bold">
              {getInitials(user!.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold tracking-tight text-foreground">
              {user!.name}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {user!.email}
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <MenuItem href="/profile" icon={UserIcon} label="My profile" />
        <MenuItem href="/orders" icon={Receipt} label="My orders" badge="2" />
        <MenuItem href="/favorites" icon={Heart} label="Saved places" />
        <MenuItem href="/profile/settings" icon={Settings} label="Settings" />

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={() => signOut()}
          className="cursor-pointer rounded-lg px-2 py-2 text-sm font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogOut size={13} strokeWidth={2.25} className="mr-2" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MenuItem({
  href,
  icon: Icon,
  label,
  badge,
}: {
  href: string
  icon: typeof UserIcon
  label: string
  badge?: string
}) {
  return (
    <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2 py-2 text-sm font-medium focus:bg-secondary">
      <Link href={href} className="flex items-center gap-2">
        <Icon size={14} strokeWidth={2.25} className="text-foreground/70" />
        <span className="flex-1 text-foreground">{label}</span>
        {badge && (
          <span
            className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1.5 text-[10px] font-bold tabular-nums text-background"
          >
            {badge}
          </span>
        )}
      </Link>
    </DropdownMenuItem>
  )
}
