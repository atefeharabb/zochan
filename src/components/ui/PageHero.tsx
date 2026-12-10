import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { PictureFill } from "@/components/ui/Picture";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

export function PageHero({
  eyebrow,
  title,
  lead,
  crumbs,
  homeLabel,
  image,
  imageAlt,
  children,
  compact = false,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  crumbs?: Crumb[];
  homeLabel: string;
  image?: string;
  imageAlt?: string;
  children?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      {image ? (
        <>
          <PictureFill image={image} alt={imageAlt ?? ""} sizes="100vw" priority className="opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/92 to-navy/50" aria-hidden="true" />
        </>
      ) : (
        <div
          className="absolute inset-0 bg-[radial-gradient(120%_140%_at_100%_0%,rgba(37,99,235,0.28),transparent_55%)]"
          aria-hidden="true"
        />
      )}
      <div className="pointer-events-none absolute inset-0 grid-overlay opacity-40" aria-hidden="true" />

      <div className={cn("shell relative", compact ? "pb-12 pt-28 sm:pt-32" : "pb-16 pt-32 sm:pt-36 lg:pb-20")}>
        {crumbs?.length ? (
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-[12px] text-slate-400">
              <li>
                <Link href={homeLabel.startsWith("/") ? homeLabel : "#"} className="inline-flex items-center gap-1 hover:text-white">
                  <Home className="h-3 w-3" aria-hidden="true" />
                </Link>
              </li>
              {crumbs.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                  <ChevronRight className="h-3 w-3 text-slate-600 rtl:rotate-180" aria-hidden="true" />
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-white">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-slate-200">
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className="w-full max-w-none">
          {eyebrow ? (
            <p className="eyebrow eyebrow-light">
              <span className="sr-only">—</span>
              {eyebrow}
            </p>
          ) : null}
          <h1 className="display mt-4 text-display-lg text-white">{title}</h1>
          {lead ? <p className="mt-5 max-w-none text-[15px] leading-[1.85] text-slate-300 sm:text-base">{lead}</p> : null}
        </div>

        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}
