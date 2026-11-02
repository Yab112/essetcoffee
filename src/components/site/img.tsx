import { preload } from "react-dom";
import imageLoader from "@/lib/image-loader";
import { cn } from "@/lib/utils";

// The website's image tag. A plain <img> with a responsive srcset built by the
// same Cloudinary loader next/image uses, but rendered entirely on the server:
// no client component, no hydration, no JavaScript per photo.
//
// - `fill` covers the nearest positioned parent (like next/image's fill).
// - `priority` is for the one LCP photo per page: fetched eagerly at high
//   priority and preloaded from the document head.
// - `quality` lowers the Cloudinary quality for photos shown dimmed behind text.

const WIDTHS = [128, 256, 384, 480, 640, 828, 1080, 1280, 1600, 1920, 2400];

type Props = {
  src: string;
  alt?: string;
  sizes: string;
  fill?: boolean;
  priority?: boolean;
  /** "eager" for photos that must be ready before they are shown (hover swaps). */
  loading?: "lazy" | "eager";
  quality?: number;
  className?: string;
  style?: React.CSSProperties;
};

export function Img({ src, alt = "", sizes, fill, priority, loading, quality, className, style }: Props) {
  const local = src.startsWith("/") && !src.startsWith("//");
  const srcSet = local ? undefined : WIDTHS.map((w) => `${imageLoader({ src, width: w, quality })} ${w}w`).join(", ");
  const fallback = local ? src : imageLoader({ src, width: 1280, quality });
  if (priority) preload(fallback, { as: "image", imageSrcSet: srcSet, imageSizes: sizes, fetchPriority: "high" });
  return (
    // eslint-disable-next-line @next/next/no-img-element -- server-rendered responsive image, see above
    <img
      src={fallback}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? "eager" : (loading ?? "lazy")}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={cn(fill && "absolute inset-0 size-full", className)}
      style={style}
    />
  );
}
