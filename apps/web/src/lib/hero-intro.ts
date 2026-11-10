import { PHOTOS } from "@eset/shared/photos";

// The home hero's "From space to our farm" intro. Rendered by scripts/hero
// (sources, licences and attribution: docs/hero-imagery.md). Bump the ?v= when
// the files are re-rendered so browsers and the CDN pick up the new ones.
const V = "1";

export const HERO_INTRO = {
  landscape: { webm: `/hero/intro-1920x1080.webm?v=${V}`, mp4: `/hero/intro-1920x1080.mp4?v=${V}` },
  portrait: { webm: `/hero/intro-1080x1920.webm?v=${V}`, mp4: `/hero/intro-1080x1920.mp4?v=${V}` },
  credit: "Imagery: NASA Blue Marble & HLS (GIBS) · Contains modified Copernicus Sentinel data 2026",
  /** The video's last frame is this photo at scale(1.15), centred. */
  endsOn: PHOTOS.dryingBedsAerial,
};

/** Seconds into the video when each place name appears (from render.py's camera). */
export const HERO_INTRO_AT = { country: 2.9, region: 5.2, farm: 8.3 };
