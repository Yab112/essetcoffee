
// next/image loader. Cloudinary does the resizing and picks AVIF/WebP per
// browser (f_auto,q_auto), so images are optimised at the CDN edge and never
// pass through our server. Other URLs are served unchanged.
const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\//;

export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const match = src.match(CLOUDINARY);
  if (match) {
    const q = quality ? `q_${quality}` : "q_auto";
    return src.replace(CLOUDINARY, `https://res.cloudinary.com/${match[1]}/image/upload/f_auto,${q},c_limit,w_${width}/`);
  }
  if (src.startsWith("/")) return src;
  // Unknown remote host: let the browser fetch it as-is.
  return src.includes("?") ? `${src}&w=${width}` : `${src}#w=${width}`;
}
