export const PERMISSIONS = {
  "dashboard.view": "View dashboard",
  "products.manage": "Manage products",
  "categories.manage": "Manage categories",
  "articles.manage": "Manage articles",
  "pages.manage": "Manage pages",
  "media.manage": "Manage media library",
  "gallery.manage": "Manage gallery",
  "quotes.manage": "Manage quote requests",
  "messages.manage": "Manage contact messages",
  "settings.manage": "Manage site settings",
  "users.manage": "Manage users and roles",
  "seo.manage": "Manage SEO metadata",
  "translations.manage": "Manage translations",
  "audit.view": "View audit log",
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as PermissionKey[];

export const PERMISSION_GROUPS: Record<string, PermissionKey[]> = {
  Overview: ["dashboard.view", "audit.view"],
  Catalogue: ["products.manage", "categories.manage"],
  Content: ["articles.manage", "pages.manage", "media.manage", "gallery.manage", "translations.manage"],
  Commercial: ["quotes.manage", "messages.manage"],
  Platform: ["settings.manage", "users.manage", "seo.manage"],
};

export const ROLE_DEFINITIONS = [
  {
    key: "super_admin",
    name: "Super Admin",
    description: "Full platform control including users, roles and settings.",
    permissions: ALL_PERMISSIONS,
  },
  {
    key: "admin",
    name: "Admin",
    description: "Manages catalogue, content, enquiries and settings; cannot manage users.",
    permissions: ALL_PERMISSIONS.filter((permission) => permission !== "users.manage"),
  },
  {
    key: "content_manager",
    name: "Content Manager",
    description: "Edits articles, pages, media, gallery, translations and SEO metadata.",
    permissions: [
      "dashboard.view",
      "articles.manage",
      "pages.manage",
      "media.manage",
      "gallery.manage",
      "translations.manage",
      "seo.manage",
    ] as PermissionKey[],
  },
  {
    key: "product_manager",
    name: "Product Manager",
    description: "Maintains products, categories, media and product translations.",
    permissions: [
      "dashboard.view",
      "products.manage",
      "categories.manage",
      "media.manage",
      "translations.manage",
    ] as PermissionKey[],
  },
] as const;

export function homeFor(permissions: PermissionKey[]): string {
  if (permissions.includes("dashboard.view")) return "/admin";
  if (permissions.includes("products.manage")) return "/admin/products";
  if (permissions.includes("articles.manage")) return "/admin/articles";
  if (permissions.includes("quotes.manage")) return "/admin/quotes";
  return "/admin/login";
}
