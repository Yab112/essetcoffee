import { z } from "zod";

// Building blocks of a campaign email. Shared by the editor (client), the
// preview and the sender (server). Kept small on purpose: every block renders
// to table-based HTML that holds up in Outlook, Gmail and Apple Mail.
//
// Text fields accept a tiny markup: **bold**, *italic*, [label](https://…),
// "- " bullet lines, and merge tags {{name}}, {{name|there}}, {{company}}.

const str = (max: number) => z.string().max(max).default("");
const url = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^(https?:\/\/|mailto:|tel:)/i.test(v), "Use a full address starting with https://")
  .default("");

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: str(200), size: z.enum(["xl", "lg", "md"]).default("lg") }),
  z.object({ type: z.literal("text"), text: str(8000) }),
  z.object({ type: z.literal("image"), src: url, alt: str(200), href: url, caption: str(300) }),
  z.object({ type: z.literal("button"), label: str(80), url, style: z.enum(["solid", "outline"]).default("solid") }),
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
  }),
  z.object({ type: z.literal("quote"), text: str(1000), cite: str(160) }),
  z.object({ type: z.literal("facts"), items: z.array(z.object({ value: str(30), label: str(60) })).max(4).default([]) }),
  z.object({ type: z.literal("divider") }),
  z.object({ type: z.literal("spacer"), size: z.enum(["sm", "md", "lg"]).default("md") }),
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];

export const blocksSchema = z.array(blockSchema).max(60);

export const BLOCK_LABELS: Record<BlockType, { label: string; hint: string }> = {
  heading: { label: "Heading", hint: "A title or section heading" },
  text: { label: "Text", hint: "Paragraphs, bold, links and bullet lists" },
  image: { label: "Image", hint: "A full-width photo, optionally linked" },
  button: { label: "Button", hint: "One clear call to action" },
  coffee: { label: "Coffee lot", hint: "A lot card: photo, cup notes, key facts and a link" },
  quote: { label: "Quote", hint: "A buyer testimonial or a line from the farm" },
  facts: { label: "Key figures", hint: "Up to four big numbers with labels" },
  divider: { label: "Divider", hint: "A thin line between sections" },
  spacer: { label: "Space", hint: "Extra breathing room" },
};

export function emptyBlock(type: BlockType): Block {
  switch (type) {
    case "heading":
      return { type, text: "", size: "lg" };
    case "text":
      return { type, text: "" };
    case "image":
      return { type, src: "", alt: "", href: "", caption: "" };
    case "button":
      return { type, label: "", url: "", style: "solid" };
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
  }
}

/** A sensible first draft so a new campaign never starts from a blank page. */
export function starterBlocks(siteUrl: string): Block[] {
  return [
    { type: "heading", text: "New-crop Ethiopian lots are ready to sample", size: "xl" },
    {
      type: "text",
      text: "Dear {{first_name|friend}},\n\nThe new harvest is in, cupped and graded. Below are the lots we are most excited about this season. Every one is traceable to the washing station or our own farm.",
    },
    { type: "button", label: "See the offer list", url: `${siteUrl}/en/coffees`, style: "solid" },
    { type: "divider" },
    { type: "text", text: "Reply to this email to request samples. We ship them by courier within a week." },
  ];
}
