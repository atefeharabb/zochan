import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  variant?: "dark" | "light";
  showTagline?: boolean;
  className?: string;
  label: string;
};

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("h-9 w-9 shrink-0", className)}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M24 2.8 41.6 13v22L24 45.2 6.4 35V13z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M9.6 22.4h28.8" stroke="#F97316" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="22.4" r="4.4" fill="currentColor" />
      <circle cx="24" cy="22.4" r="2.1" fill="#F97316" />
    </svg>
  );
}

export function Logo({ href = "/", variant = "dark", showTagline = true, className, label }: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className={variant === "light" ? "text-white" : "text-navy"} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[17px] font-semibold uppercase tracking-[0.18em]",
            variant === "light" ? "text-white" : "text-navy"
          )}
        >
          Zouchan
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[8.5px] font-medium uppercase tracking-[0.24em]",
              variant === "light" ? "text-slate-400" : "text-slate-500"
            )}
          >
            Copper Industries
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return <span aria-label={label}>{content}</span>;
  return (
    <Link href={href} aria-label={label} className="group inline-flex items-center">
      {content}
    </Link>
  );
}
