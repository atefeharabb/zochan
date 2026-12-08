import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Picture } from "@/components/ui/Picture";
import { cn } from "@/lib/utils";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  short?: string | null;
  image?: string | null;
  category?: string | null;
  index?: number;
  applications?: string | null;
};

export function ProductCard({
  product,
  href,
  ctaLabel,
  className,
}: {
  product: ProductCardData;
  href: string;
  ctaLabel: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-card border border-slate-200/90 bg-white transition-all duration-300 ease-industrial hover:-translate-y-1 hover:border-slate-300 hover:shadow-lift",
        className
      )}
    >
      <div className="relative overflow-hidden">
        <Picture
          image={product.image ?? "products/brass-round-bars"}
          alt={product.name}
          ratio="4 / 3"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          imgClassName="transition-transform duration-700 ease-industrial group-hover:scale-[1.05]"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-navy/45 via-transparent to-transparent opacity-70" aria-hidden="true" />
        {typeof product.index === "number" ? (
          <span className="absolute start-4 top-4 rounded-md bg-white/95 px-2 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-navy backdrop-blur">
            {String(product.index).padStart(2, "0")}
          </span>
        ) : null}
        {product.category ? (
          <span className="absolute bottom-4 start-4 rounded-full bg-navy/75 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.12em] text-white backdrop-blur">
            {product.category}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-[17px] font-semibold text-navy transition-colors group-hover:text-industrial-700">
          {product.name}
        </h3>
        {product.short ? (
          <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-slate-500">{product.short}</p>
        ) : null}

        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-navy">
            {ctaLabel}
          </span>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-400 transition-all duration-300 group-hover:border-copper-500 group-hover:bg-copper-500 group-hover:text-white">
            <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
