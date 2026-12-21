import { LucideIcon } from "lucide-react";

export interface DropdownItem {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

export interface MobileTabLink {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

export interface MobileTab {
  key: "discover" | "navigate";
  label: string;
  links: MobileTabLink[];
}
