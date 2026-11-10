import { z } from "zod";
import { emptyRich, sanitizeRich, type RichDoc } from "./rich";

// Building blocks of a campaign email. Shared by the builder (client), the
// preview and the sender (server). Every block renders to table-based HTML
// that holds up in Outlook, Gmail and Apple Mail (see render.ts).
//
// Long text is a structured rich-text document (rich.ts). One-line text
// (headings, button labels) is a plain string in which the reader's name or
// company is written {{first_name|friend}}; the builder shows those as
// chips, never as the braces.

const str = (max: number) => z.string().max(max).default("");
const url = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^(https?:\/\/|mailto:|tel:)/i.test(v), "A link is not a web address. Pick it again with “Link”.")
  .default("");

/** Rich text; old campaigns stored a string with a tiny markup, converted here. */
const rich = z.unknown().transform((v): RichDoc => (v == null || v === "" ? emptyRich() : sanitizeRich(v)));

export const BACKGROUNDS = ["none", "paper", "mist", "sage", "forest"] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** Layout settings every block can have; all optional so old blocks stay valid. */
export const lookSchema = z
  .object({
    align: z.enum(["left", "center", "right"]).optional(),
    bg: z.enum(BACKGROUNDS).optional(),
    space: z.enum(["sm", "md", "lg"]).optional(),
  })
  .optional();
export type Look = NonNullable<z.infer<typeof lookSchema>>;

const lotRow = z.object({
  lotCode: str(40),
  name: str(160),
  notes: str(200),
  region: str(80),
  process: str(40),
  grade: str(20),
  altitude: str(40),
  url,
});
export type LotRow = z.infer<typeof lotRow>;

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: str(200), size: z.enum(["xl", "lg", "md"]).default("lg"), look: lookSchema }),
  z.object({ type: z.literal("text"), text: rich, look: lookSchema }),
  z.object({
    type: z.literal("image"),
    src: url,
    alt: str(200),
    href: url,
    caption: str(300),
    width: z.enum(["full", "large", "medium", "small"]).optional(),
    look: lookSchema,
  }),
  z.object({
    type: z.literal("button"),
    label: str(80),
    url,
    style: z.enum(["solid", "outline"]).default("solid"),
    color: z.enum(["forest", "sun", "ink"]).optional(),
    look: lookSchema,
  }),
  z.object({
    type: z.literal("coffee"),
    image: url,
    eyebrow: str(120),
    title: str(160),
    notes: str(300),
    body: str(1200),
    facts: z.array(z.object({ label: str(40), value: str(60) })).max(4).default([]),
    url,
    cta: str(60),
    look: lookSchema,
  }),
  z.object({ type: z.literal("quote"), text: str(1000), cite: str(160), look: lookSchema }),
  z.object({ type: z.literal("facts"), items: z.array(z.object({ value: str(30), label: str(60) })).max(4).default([]), look: lookSchema }),
  z.object({ type: z.literal("divider"), look: lookSchema }),
  z.object({ type: z.literal("spacer"), size: z.enum(["sm", "md", "lg"]).default("md"), look: lookSchema }),
  z.object({
    type: z.literal("columns"),
    image: url,
    alt: str(200),
    href: url,
    side: z.enum(["left", "right"]).default("left"),
    heading: str(160),
    text: rich,
    label: str(80),
    url,
    look: lookSchema,
  }),
  z.object({
    type: z.literal("lots"),
    title: str(160),
    rows: z.array(lotRow).max(12).default([]),
    label: str(80),
    url,
    look: lookSchema,
  }),
  z.object({
    type: z.literal("event"),
    eyebrow: str(60),
    name: str(160),
    dates: str(80),
    city: str(80),
    venue: str(160),
    booth: str(40),
    text: str(600),
    label: str(80),
    url,
    look: lookSchema,
  }),
  z.object({
    type: z.literal("signature"),
    photo: url,
    name: str(120),
    role: str(120),
    phone: str(40),
    whatsapp: str(40),
    email: str(200),
    look: lookSchema,
  }),
  z.object({ type: z.literal("social"), text: str(120), look: lookSchema }),
  z.object({ type: z.literal("video"), image: url, url, alt: str(200), caption: str(200), look: lookSchema }),
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;

export const blocksSchema = z.array(blockSchema).max(60);

export const BLOCK_LABELS: Record<BlockType, { label: string; hint: string }> = {
  heading: { label: "Heading", hint: "A title or the start of a new section" },
  text: { label: "Text", hint: "Paragraphs with bold words, links and bullet points" },
  image: { label: "Photo", hint: "A photo, with an optional link and caption" },
  button: { label: "Button", hint: "One clear thing to click, like “Request samples”" },
  coffee: { label: "Coffee lot", hint: "One lot as a card: photo, cup notes and key facts" },
  lots: { label: "Lots table", hint: "Several lots in a table, like the offer list on the website" },
  columns: { label: "Photo and text", hint: "A photo beside a short text, side by side" },
  event: { label: "Event", hint: "An exhibition or visit: dates, place, booth and a meeting button" },
  quote: { label: "Quote", hint: "A buyer’s words or a line from the farm" },
  facts: { label: "Key figures", hint: "Up to four big numbers with a label under each" },
  signature: { label: "Contact person", hint: "Who to reply to: photo, name, phone and email" },
  social: { label: "Social links", hint: "Links to our LinkedIn, Instagram and other pages" },
  video: { label: "Video", hint: "A photo that opens a video on YouTube or elsewhere" },
  divider: { label: "Line", hint: "A thin line between sections" },
  spacer: { label: "Space", hint: "Extra empty space" },
};

/** The order blocks appear in the picker. */
export const ADDABLE: BlockType[] = ["heading", "text", "image", "button", "columns", "coffee", "lots", "event", "quote", "facts", "signature", "video", "social", "divider", "spacer"];

export function emptyBlock(type: BlockType): Block {
  switch (type) {
    case "heading":
      return { type, text: "", size: "lg" };
    case "text":
      return { type, text: emptyRich() };
    case "image":
      return { type, src: "", alt: "", href: "", caption: "", width: "full" };
    case "button":
      return { type, label: "Request samples", url: "", style: "solid", color: "forest" };
    case "coffee":
      return { type, image: "", eyebrow: "", title: "", notes: "", body: "", facts: [], url: "", cta: "" };
    case "quote":
      return { type, text: "", cite: "" };
    case "facts":
      return { type, items: [{ value: "", label: "" }] };
    case "divider":
      return { type };
    case "spacer":
      return { type, size: "md" };
    case "columns":
      return { type, image: "", alt: "", href: "", side: "left", heading: "", text: emptyRich(), label: "", url: "" };
    case "lots":
      return { type, title: "", rows: [], label: "Request samples", url: "" };
    case "event":
      return { type, eyebrow: "Meet us", name: "", dates: "", city: "", venue: "", booth: "", text: "", label: "Book a meeting", url: "" };
    case "signature":
      return { type, photo: "", name: "", role: "", phone: "", whatsapp: "", email: "" };
    case "social":
      return { type, text: "Follow the harvest" };
    case "video":
      return { type, image: "", url: "", alt: "", caption: "" };
  }
}

/** Parses stored blocks, dropping ones that no longer validate. */
export function parseBlocks(v: unknown): Block[] {
  if (!Array.isArray(v)) return [];
  const out: Block[] = [];
  for (const b of v.slice(0, 60)) {
    const r = blockSchema.safeParse(b);
    if (r.success) out.push(r.data);
  }
  return out;
}
