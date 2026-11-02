import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { settingRepo } from "@/lib/db";
import { PHOTOS } from "@/lib/photos";

// Every fixed photo on the website is a named slot. The admin (Website →
// Photos) replaces any slot by upload; until then the slot uses the photo it
// was designed with. Coffees, regions, posts and team photos are edited on
// their own records, not here.
//
// Storage: settings row "media", value { "<slot key>": "<image URL>" }.
// Video slots (`kind: "video"`) hold a pasted .mp4/.webm link and are empty by default.

export const MEDIA_TAG = "media";

export type MediaSlot = { key: string; page: string; label: string; hint?: string; fallback: string; kind?: "video" };

export const MEDIA_SLOTS: MediaSlot[] = [
  { key: "home.hero", page: "Home page", label: "Hero (full screen)", hint: "Wide landscape photo, at least 2400 px wide", fallback: PHOTOS.aerialSunrise },
  {
    key: "home.heroVideo",
    page: "Home page",
    label: "Hero video (optional)",
    hint: "Paste a link to a short .mp4 or .webm (for example a Cloudinary video URL): muted, looping, about 10–20 s, under 6 MB. The hero photo shows until it plays, and instead of it on slow connections or with reduced motion.",
    fallback: "",
    kind: "video",
  },
  {
    key: "home.heroVideoPortrait",
    page: "Home page",
    label: "Hero video for phones (optional, 9:16)",
    hint: "Upright version for phones. Without it, phones get the video above, cropped to fit.",
    fallback: "",
    kind: "video",
  },
  { key: "home.intro", page: "Home page", label: "Family business: main photo", fallback: PHOTOS.founderBeds },
  { key: "home.introInset", page: "Home page", label: "Family business: small corner photo", fallback: PHOTOS.handCherries },
  { key: "home.journey1", page: "Home page", label: "Journey step 1 (Picking)", fallback: PHOTOS.handCherries },
  { key: "home.journey2", page: "Home page", label: "Journey step 2 (Processing)", fallback: PHOTOS.dryingBedsBlue },
  { key: "home.journey3", page: "Home page", label: "Journey step 3 (Drying)", fallback: PHOTOS.dryingBedsClose },
  { key: "home.journey4", page: "Home page", label: "Journey step 4 (Milling & grading)", fallback: PHOTOS.sorting },
  { key: "home.journey5", page: "Home page", label: "Journey step 5 (Cupping)", fallback: PHOTOS.elders },
  { key: "home.journey6", page: "Home page", label: "Journey step 6 (Shipping)", fallback: PHOTOS.farmerBag },
  { key: "home.roastery1", page: "Home page", label: "Roastery: first photo", fallback: PHOTOS.packCups },
  { key: "home.roastery2", page: "Home page", label: "Roastery: second photo", fallback: PHOTOS.farmerBag },
  {
    key: "home.bagLabelFront",
    page: "Home page",
    label: "3D pouch: front label artwork (optional)",
    hint: "The printed front of the Eset Coffee pouch, flat, as a PNG or JPG about 1000 × 1360 px (portrait). Replaces the generated label on the 3D pouch.",
    fallback: "",
  },
  {
    key: "home.bagLabelBack",
    page: "Home page",
    label: "3D pouch: back label artwork (optional)",
    hint: "The printed back of the pouch, same size as the front.",
    fallback: "",
  },
  { key: "home.cta", page: "Home page", label: "“Taste it before you commit” background", fallback: PHOTOS.dryingBedsAerial },

  { key: "about.hero", page: "About", label: "Hero", fallback: PHOTOS.founderPicking },
  { key: "about.facts", page: "About", label: "Leaf background behind the facts", fallback: PHOTOS.cherriesSunlit },
  { key: "about.story", page: "About", label: "Story: founder photo", fallback: PHOTOS.founderBaskets },
  { key: "about.story2", page: "About", label: "Story: second photo", fallback: PHOTOS.founderBeds },
  { key: "about.values", page: "About", label: "Values", fallback: PHOTOS.elders },
  { key: "about.impact1", page: "About", label: "Women in coffee: first photo", fallback: PHOTOS.sorting },
  { key: "about.impact2", page: "About", label: "Women in coffee: second photo", fallback: PHOTOS.community },

  { key: "quality.hero", page: "Quality", label: "Hero", fallback: PHOTOS.dryingBedsBlue },
  { key: "quality.principle1", page: "Quality", label: "Principle 1 (Ripe cherry only)", fallback: PHOTOS.handCherries },
  { key: "quality.principle2", page: "Quality", label: "Principle 2 (Slow, even drying)", fallback: PHOTOS.dryingBedsClose },
  { key: "quality.principle3", page: "Quality", label: "Principle 3 (Lots kept separate)", fallback: PHOTOS.sorting },
  { key: "quality.principle4", page: "Quality", label: "Principle 4 (Cupped twice)", fallback: PHOTOS.packCups },

  { key: "export.hero", page: "How we export", label: "Hero", fallback: PHOTOS.dryingBedsAerial },
  { key: "export.step1", page: "How we export", label: "Step 1", fallback: PHOTOS.dubai },
  { key: "export.step2", page: "How we export", label: "Step 2", fallback: PHOTOS.packCups },
  { key: "export.step3", page: "How we export", label: "Step 3", fallback: PHOTOS.london },
  { key: "export.step4", page: "How we export", label: "Step 4", fallback: PHOTOS.sorting },
  { key: "export.step5", page: "How we export", label: "Step 5", fallback: PHOTOS.farmerBag },
  { key: "export.step6", page: "How we export", label: "Step 6", fallback: PHOTOS.aerialRidge },
  { key: "export.cta", page: "How we export", label: "Closing banner background", fallback: PHOTOS.aerialValley },

  { key: "contact.photo", page: "Contact", label: "Photo beside the form", fallback: PHOTOS.founderBaskets },

  { key: "meeting.photo", page: "Book a meeting", label: "Photo beside the heading", hint: "Upright photo of the team, e.g. at an exhibition", fallback: PHOTOS.dubai },

  { key: "notFound.photo", page: "Page not found", label: "Photo beside the message", fallback: PHOTOS.cherriesBranch },

  { key: "regions.field1", page: "Region pages", label: "Field photo 1", hint: "Region pages show two of these beside the story", fallback: PHOTOS.handCherries },
  { key: "regions.field2", page: "Region pages", label: "Field photo 2", fallback: PHOTOS.sorting },
  { key: "regions.field3", page: "Region pages", label: "Field photo 3", fallback: PHOTOS.dryingBedsClose },
  { key: "regions.field4", page: "Region pages", label: "Field photo 4", fallback: PHOTOS.elders },
  { key: "regions.field5", page: "Region pages", label: "Field photo 5", fallback: PHOTOS.founderPicking },
  { key: "regions.field6", page: "Region pages", label: "Field photo 6", fallback: PHOTOS.farmerBag },
  { key: "regions.field7", page: "Region pages", label: "Field photo 7", fallback: PHOTOS.cherriesSunlit },
  { key: "regions.field8", page: "Region pages", label: "Field photo 8", fallback: PHOTOS.dryingBedsBlue },
];

export type Media = Record<string, string>;

/** URL for every slot: the admin's photo, or the original. Cached; approving a change refreshes it. */
export async function getMedia(): Promise<Media> {
  "use cache";
  cacheLife("max");
  cacheTag(MEDIA_TAG);
  const row = await (await settingRepo()).findOneBy({ key: "media" });
  const set = (row?.value ?? {}) as Record<string, string>;
  return Object.fromEntries(MEDIA_SLOTS.map((s) => [s.key, set[s.key] || s.fallback]));
}
