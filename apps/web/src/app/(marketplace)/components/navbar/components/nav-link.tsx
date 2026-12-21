"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ label, href }: { label: string; href: string }) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={`relative px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 whitespace-nowrap group ${
        isActive ? "text-paper-50" : "text-paper-50/60 hover:text-paper-50"
      }`}
    >
      {label}

      <span
        className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 rounded-full transition-all duration-300 ${
          isActive ? "w-[calc(100%-16px)]" : "w-0 group-hover:w-[calc(100%-16px)]"
        } bg-linear-to-r from-paper-50/70 via-paper-50/40 to-paper-50/10`}
      />
    </Link>
  );
}
