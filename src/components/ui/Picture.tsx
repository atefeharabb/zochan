import { cn } from "@/lib/utils";
import { getMedia, srcSet, tryGetMedia } from "@/content/media";

type PictureProps = {
  /** Media registry key, e.g. "production/twin-stream-pour". */
  image: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  /** Overrides the intrinsic ratio when the frame is cropped. */
  ratio?: string;
  width?: number;
  height?: number;
};

/**
 * Serves the pre-generated WebP derivatives. `alt` must be supplied by callers
 * for content images; decorative usages pass alt="".
 */
export function Picture({
  image,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  priority = false,
  ratio,
  width,
  height,
}: PictureProps) {
  const entry = getMedia(image);
  const available = tryGetMedia(image);
  const resolvedAlt = alt ?? entry.alt.en;

  return (
    <span
      className={cn("relative block overflow-hidden bg-slate-200", className)}
      style={{ backgroundColor: entry.color, aspectRatio: ratio ?? `${entry.width} / ${entry.height}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={entry.sources[entry.sources.length - 1]?.path}
        srcSet={srcSet(entry)}
        sizes={sizes}
        alt={resolvedAlt}
        width={width ?? entry.width}
        height={height ?? entry.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={cn("h-full w-full object-cover", imgClassName)}
        data-media-available={available ? "true" : "false"}
      />
    </span>
  );
}

export function PictureFill({
  image,
  alt = "",
  sizes = "100vw",
  priority = false,
  className,
  imgClassName,
}: {
  image: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  const entry = getMedia(image);
  return (
    <span className={cn("absolute inset-0 block overflow-hidden", className)} style={{ backgroundColor: entry.color }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={entry.sources[entry.sources.length - 1]?.path}
        srcSet={srcSet(entry)}
        sizes={sizes}
        alt={alt}
        width={entry.width}
        height={entry.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={cn("h-full w-full object-cover", imgClassName)}
      />
    </span>
  );
}
