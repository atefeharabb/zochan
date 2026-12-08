"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  ExternalLink,
  CalendarDays,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Newspaper,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/server/auth";

const ICONS: Record<string, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  quotes: MessageSquareQuote,
  messages: Mail,
  products: FolderTree,
  categories: BarChart3,
  articles: Newspaper,
  pages: FileText,
  events: CalendarDays,
  media: ImageIcon,
  gallery: Images,
  translations: ScrollText,
  users: Users,
  settings: Settings,
  audit: ShieldCheck,
};

export type AdminNavItem = { key: string; label: string; href: string };
export type AdminNavGroup = { label: string; items: AdminNavItem[] };

export function AdminShell({
  user,
  groups,
  children,
  logout,
  siteHref,
  siteLabel,
  roleLabel,
}: {
  user: SessionUser;
  groups: AdminNavGroup[];
  children: React.ReactNode;
  logout: () => Promise<void>;
  siteHref: string;
  siteLabel: string;
  roleLabel: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link href="/admin" className="flex items-center gap-2.5">
          <LogoMark className="h-7 w-7 text-white" />
          <span className="leading-none">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.2em] text-white">Zouchan</span>
            <span className="mt-0.5 block text-[9px] uppercase tracking-[0.2em] text-slate-500">Admin console</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-slate-400 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="px-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-slate-500">{group.label}</p>
            <ul className="mt-2 space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICONS[item.key] ?? LayoutDashboard;
                const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
                        active
                          ? "bg-white/10 font-semibold text-white"
                          : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          href={siteHref}
          target="_blank"
          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          {siteLabel}
        </Link>
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-white/5 p-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-copper-500/20 text-[11px] font-semibold text-copper-300">
            {user.name.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-medium text-white">{user.name}</p>
            <p className="truncate text-[10px] uppercase tracking-wider text-slate-500">{roleLabel}</p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              aria-label="Sign out"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 bg-navy lg:block">{sidebar}</aside>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} aria-hidden="true" />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="relative h-full w-64 bg-navy shadow-2xl rtl:ms-auto"
            >
              {sidebar}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="lg:ms-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-600 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <p className="hidden text-[11.5px] text-slate-400 sm:block">
            Zouchan Copper Industries · Content &amp; commercial console
          </p>
          <div className="ms-auto flex items-center gap-2">
            <Link
              href={siteHref}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-[11.5px] font-medium text-slate-600 hover:border-navy hover:text-navy"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{siteLabel}</span>
            </Link>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
