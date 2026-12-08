import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { can } from "@/server/auth";
import { logoutAction } from "@/app/admin/actions/auth";
import { AdminShell, type AdminNavGroup } from "@/components/admin/AdminShell";
import type { PermissionKey } from "@/server/permissions";

export const dynamic = "force-dynamic";

const NAV: { group: string; items: { key: string; label: string; href: string; permission: PermissionKey }[] }[] = [
  {
    group: "Overview",
    items: [
      { key: "dashboard", label: "Dashboard", href: "/admin", permission: "dashboard.view" },
      { key: "audit", label: "Audit log", href: "/admin/audit", permission: "audit.view" },
    ],
  },
  {
    group: "Commercial",
    items: [
      { key: "quotes", label: "Quote requests", href: "/admin/quotes", permission: "quotes.manage" },
      { key: "messages", label: "Messages", href: "/admin/messages", permission: "messages.manage" },
    ],
  },
  {
    group: "Catalogue",
    items: [
      { key: "products", label: "Products", href: "/admin/products", permission: "products.manage" },
      { key: "categories", label: "Categories", href: "/admin/categories", permission: "categories.manage" },
    ],
  },
  {
    group: "Content",
    items: [
      { key: "articles", label: "Articles", href: "/admin/articles", permission: "articles.manage" },
      { key: "pages", label: "Pages", href: "/admin/pages", permission: "pages.manage" },
      { key: "events", label: "Exhibitions", href: "/admin/events", permission: "pages.manage" },
      { key: "media", label: "Media library", href: "/admin/media", permission: "media.manage" },
      { key: "gallery", label: "Gallery", href: "/admin/gallery", permission: "gallery.manage" },
      { key: "translations", label: "Translations", href: "/admin/translations", permission: "translations.manage" },
    ],
  },
  {
    group: "Platform",
    items: [
      { key: "users", label: "Users & roles", href: "/admin/users", permission: "users.manage" },
      { key: "settings", label: "Site settings", href: "/admin/settings", permission: "settings.manage" },
    ],
  },
];

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const groups: AdminNavGroup[] = NAV.map((group) => ({
    label: group.group,
    items: group.items
      .filter((item) => can(user, item.permission))
      .map(({ key, label, href }) => ({ key, label, href })),
  })).filter((group) => group.items.length > 0);

  return (
    <AdminShell
      user={user}
      groups={groups}
      logout={logoutAction}
      siteHref="/en"
      siteLabel="View website"
      roleLabel={user.role.name}
    >
      {children}
    </AdminShell>
  );
}
