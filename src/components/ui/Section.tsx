import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  id,
  children,
  className,
  tone = "light",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  tone?: "light" | "muted" | "dark" | "white";
}) {
  const tones = {
    light: "bg-white text-slate-700",
    white: "bg-slate-50 text-slate-700",
    muted: "bg-slate-50 text-slate-700",
    dark: "bg-navy text-slate-300",
  };
  return (
    <section id={id} className={cn("relative py-16 sm:py-20 lg:py-24", tones[tone], className)}>
      {children}
    </section>
  );
}

export function Shell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("shell", className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "start",
  tone = "light",
  className,
  aside,
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: "start" | "center";
  tone?: "light" | "dark";
  className?: string;
  aside?: ReactNode;
  id?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between",
        align === "center" && "items-center text-center lg:flex-col lg:items-center",
        className
      )}
    >
      <div className={cn("w-full max-w-none", align === "center" && "mx-auto")}>
        {eyebrow ? (
          <p className={cn("eyebrow", dark && "eyebrow-light")}>
            <span className="sr-only">—</span>
            {eyebrow}
          </p>
        ) : null}
        <h2
          id={id}
          className={cn(
            "display mt-4 text-display-md",
            dark ? "text-white" : "text-navy",
            align === "center" && "mx-auto"
          )}
        >
          {title}
        </h2>
        {lead ? (
          <p className={cn("lead mt-4 max-w-none", dark && "text-slate-300", align === "center" && "mx-auto")}>
            {lead}
          </p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("hairline", className)} />;
}

export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400",
        className
      )}
    >
      {children}
    </p>
  );
}
