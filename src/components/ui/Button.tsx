import Link from "next/link";
import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "copper" | "outline" | "ghost" | "light";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 ease-industrial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-industrial-600 text-white shadow-[0_10px_24px_-14px_rgba(37,99,235,0.9)] hover:bg-industrial-700 hover:-translate-y-0.5 focus-visible:ring-industrial-500",
  copper:
    "bg-copper-500 text-white shadow-[0_10px_24px_-14px_rgba(249,115,22,0.9)] hover:bg-copper-600 hover:-translate-y-0.5 focus-visible:ring-copper-400",
  outline:
    "border border-slate-300 bg-white text-navy hover:border-navy hover:bg-slate-50 focus-visible:ring-slate-400",
  ghost: "text-navy hover:bg-slate-100 focus-visible:ring-slate-400",
  light:
    "border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/16 focus-visible:ring-white/70",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  target,
  rel,
  prefetch,
}: CommonProps & {
  href: string;
  target?: string;
  rel?: string;
  prefetch?: boolean;
}) {
  const classes = cn(base, variants[variant], sizes[size], className);
  if (href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a href={href} className={classes} target={target} rel={rel}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} prefetch={prefetch}>
      {children}
    </Link>
  );
}
