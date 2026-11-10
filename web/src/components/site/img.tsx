import NextImage from "next/image";
import imageLoader from "@/lib/image-loader";
import { cn } from "@eset/ui/utils";

// The website's image tag. A plain <img> with a responsive srcset built by the
// same Cloudinary loader next/image uses, but rendered entirely on the server:
// no client component, no hydration, no JavaScript per photo.
//
// - `fill` covers the nearest positioned parent (like next/image's fill).
// - `priority` is for the one LCP photo per page. That one photo goes through
//   next/image, which preloads it from the document head. A plain eager <img>
//   (or ReactDOM.preload) is downloaded again whenever Next renders a
//   prefetched page ahead of navigation, so every desktop page would pull
//   every other page's hero photo (~1 MB, measured); a lazy hero loads late.
// - `quality` lowers the Cloudinary quality for photos shown dimmed behind text.

// Few widths on purpose: every candidate URL is written into the HTML and again
// into the RSC payload, so 11 widths cost ~50 KB of markup on the home page.
const WIDTHS = [384, 640, 960, 1280, 1920, 2560];
const FIXED_WIDTHS = [128, 256, 384, 640];

/** Candidate widths: for a fixed size like "64px", just 1x and 2x; otherwise the general set. */
function widthsFor(sizes: string) {
  const px = /^(\d+)px$/.exec(sizes.trim());
  if (!px) return WIDTHS;
  const n = Number(px[1]);
  const one = FIXED_WIDTHS.find((w) => w >= n) ?? WIDTHS[0];
  const two = FIXED_WIDTHS.find((w) => w >= n * 2) ?? WIDTHS[1];
  return one === two ? [one] : [one, two];
}

type Props = {
  src: string;
  alt?: string;
  sizes: string;
  fill?: boolean;
  priority?: boolean;
  /** "eager" only when a photo must be ready before it is shown; costs bytes on every prefetch. */
  loading?: "lazy" | "eager";
  quality?: number;
  className?: string;
  style?: React.CSSProperties;
};

export function Img({ src, alt = "", sizes, fill, priority, loading, quality, className, style }: Props) {
  if (priority)
    return (
      <NextImage src={src} alt={alt} sizes={sizes} fill={fill} priority quality={quality} className={className} style={style} {...(fill ? {} : { width: 1600, height: 1000 })} />
    );
  const local = src.startsWith("/") && !src.startsWith("//");
  const srcSet = local ? undefined : widthsFor(sizes).map((w) => `${imageLoader({ src, width: w, quality })} ${w}w`).join(", ");
  const fallback = local ? src : imageLoader({ src, width: 1280, quality });
  return (
    // eslint-disable-next-line @next/next/no-img-element -- server-rendered responsive image, see above
    <img
      src={fallback}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={loading ?? "lazy"}
      decoding="async"
      className={cn(fill && "absolute inset-0 size-full", className)}
      style={style}
    />
  );
}
