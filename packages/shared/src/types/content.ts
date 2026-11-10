import type { Localized } from "../i18n/config";

// Website content. Every customer-facing text field is a `Localized` jsonb
// value ({ en, ar, zh, am }); English is required, the rest fall back to it.

export const COFFEE_PROCESSES = ["washed", "natural", "honey", "anaerobic"] as const;
export type CoffeeProcess = (typeof COFFEE_PROCESSES)[number];

export const COFFEE_STATUSES = ["spot", "afloat", "at_origin", "pre_shipment", "sold_out"] as const;
export type CoffeeStatus = (typeof COFFEE_STATUSES)[number];

export const COFFEE_TIERS = ["specialty", "premium", "commercial"] as const;
export type CoffeeTier = (typeof COFFEE_TIERS)[number];

export interface Origin {
  id: string;
  slug: string;
  name: Localized;
  summary: Localized;
  story: Localized;
  altitudeMin: number | null;
  altitudeMax: number | null;
  /** Month numbers 1–12 when cherries are picked. */
  harvestMonths: number[];
  /** Typical flavour words for the region, English keys. */
  profile: Localized;
  /** Administrative zone and regional state, e.g. "Gedeo Zone, South Ethiopia". */
  zone: Localized;
  /** Main growing districts (woredas), comma separated. */
  keyAreas: string | null;
  varieties: string | null;
  /** Processes the region is known for (CoffeeProcess keys). */
  processes: string[];
  /** Typical export grade range, e.g. "G1–G2". */
  grades: string | null;
  soil: Localized;
  /** Annual rainfall, e.g. "1,200–1,800 mm". */
  rainfall: string | null;
  /** Cup character on a 1–5 scale (typical for the region). */
  acidity: number | null;
  body: number | null;
  sweetness: number | null;
  /** Who buys it and how it is used: roast style, menus, blends. */
  bestFor: Localized;
  /** What Eset does in the region: own farm, partner stations, etc. */
  ourWork: Localized;
  /** Centre of the growing area, for the map. */
  lat: number | null;
  lng: number | null;
  image: string | null;
  published: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  coffees?: Coffee[];
}

export interface Coffee {
  id: string;
  slug: string;
  /** Short lot code buyers quote back to us, e.g. "ESC-YRG-G1-W24". */
  lotCode: string;
  name: Localized;
  originId: string | null;
  origin?: Origin | null;
  /** Woreda, kebele or washing station. */
  locality: string | null;
  process: CoffeeProcess;
  grade: string;
  tier: CoffeeTier;
  altitudeMin: number | null;
  altitudeMax: number | null;
  varieties: string | null;
  cupScore: number | null;
  /** Cup notes, comma separated, per language. */
  notes: Localized;
  description: Localized;
  cropYear: string | null;
  bagSize: string | null;
  bagsAvailable: number | null;
  status: CoffeeStatus;
  certifications: string[];
  images: string[];
  featured: boolean;
  published: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export const POST_KINDS = ["exhibition", "news", "harvest"] as const;
export type PostKind = (typeof POST_KINDS)[number];

export interface Post {
  id: string;
  slug: string;
  kind: PostKind;
  title: Localized;
  excerpt: Localized;
  body: Localized;
  location: string | null;
  eventDate: string | null;
  cover: string | null;
  gallery: string[];
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamMember {
  id: string;
  name: string;
  role: Localized;
  bio: Localized;
  /** Markets this person looks after, e.g. "Middle East, China". */
  markets: string | null;
  email: string | null;
  phone: string | null;
  photo: string | null;
  published: boolean;
  sortOrder: number;
  createdAt: Date;
}

export const INQUIRY_KINDS = ["sample", "quote", "contact", "meeting"] as const;
export type InquiryKind = (typeof INQUIRY_KINDS)[number];

export const INQUIRY_STATUSES = ["new", "contacted", "samples_sent", "negotiating", "won", "lost", "archived"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface Inquiry {
  id: string;
  kind: InquiryKind;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  country: string | null;
  /** Destination port or city. */
  destination: string | null;
  /** Lot codes the buyer picked. */
  lots: string[];
  volume: string | null;
  message: string | null;
  /** Type-specific answers (address, quantity, call slots…), one shape per kind: see lib/inquiry/details. Null on old rows. */
  details: Record<string, unknown> | null;
  /** Price offers: "FOB", "CIF", "CFR" or "FCA". */
  incoterm: string | null;
  /** Price offers: the quantity as the buyer gave it, e.g. "2 × container". */
  quantity: string | null;
  locale: string;
  status: InquiryStatus;
  starred: boolean;
  adminNote: string | null;
  /** The automatic "we received your request" email to the buyer. */
  replyStatus: "sent" | "logged" | "failed" | null;
  replySentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Key/value settings edited from the admin (contact details, numbers, links). */
export interface Setting {
  key: string;
  value: unknown;
  updatedAt: Date;
}
