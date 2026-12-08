import { Picture } from "@/components/ui/Picture";
import { tryGetMedia } from "@/content/media";
import { cn } from "@/lib/utils";

export function CoverImage({
  source,
  alt,
  ratio = "16 / 10",
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority,
}: {
  source?: string | null;
  alt: string;
  ratio?: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!source) {
    return (
      <span
        className={cn("block bg-slate-100", className)}
        style={{ aspectRatio: ratio }}
        aria-hidden="true"
      />
    );
  }

  const registered = tryGetMedia(source);
  if (registered) {
    return (
      <Picture
        image={source}
        alt={alt}
        ratio={ratio}
        className={className}
        imgClassName={imgClassName}
        sizes={sizes}
        priority={priority}
      />
    );
  }

  return (
    <span className={cn("relative block overflow-hidden bg-slate-100", className)} style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={source}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn("h-full w-full object-cover", imgClassName)}
      />
    </span>
  );
}
