import type { Block, BlockOf, LotRow } from "./blocks";
import { richFromLegacy } from "./rich";

// Ready-made designs for "New campaign". Real block lists, filled with
// sensible Eset wording and the actual lots, regions and people from the
// database, so a new campaign starts nearly finished.

export type LotPick = { id: string; label: string; row: LotRow; block: BlockOf<"coffee">; image: string; featured: boolean };
export type PersonPick = { id: string; name: string; role: string; phone: string; whatsapp: string; email: string; photo: string };
export type EventPick = { id: string; name: string; dates: string; city: string; venue: string; url: string; image: string };
export type RegionPick = { slug: string; name: string; summary: string; image: string; url: string };

export type TemplateData = {
  /** Page address helper for the template's language (en). */
  page: (path: string) => string;
  lots: LotPick[];
  regions: RegionPick[];
  event: EventPick | null;
  person: PersonPick | null;
  siteEmail: string;
  year: number;
};

export type EmailDesign = { key: string; name: string; description: string; subject: string; preheader: string; blocks: Block[]; saved?: boolean };

const t = (s: string) => richFromLegacy(s);

const sampleLink = (d: TemplateData, lots: LotPick[]) => d.page(`/contact?type=sample${lots.length ? `&lot=${lots.map((l) => encodeURIComponent(l.row.lotCode)).join(",")}` : ""}`);

function signature(d: TemplateData): Block[] {
  if (!d.person) return [{ type: "text", text: t("Warm regards,\nThe Eset Coffee team") }];
  const p = d.person;
  return [
    { type: "text", text: t("Warm regards,") },
    { type: "signature", photo: p.photo, name: p.name, role: p.role, phone: p.phone, whatsapp: p.whatsapp, email: p.email || d.siteEmail },
  ];
}

const lotsTable = (d: TemplateData, lots: LotPick[], title = ""): Block => ({
  type: "lots",
  title,
  rows: lots.map((l) => l.row),
  label: "Request samples",
  url: sampleLink(d, lots),
});

export function builtInDesigns(d: TemplateData): EmailDesign[] {
  const featured = [...d.lots.filter((l) => l.featured), ...d.lots.filter((l) => !l.featured)];
  const six = featured.slice(0, 6);
  const three = featured.slice(0, 3);
  const star = featured[0];
  const region = d.regions[0];
  const heroImage = star?.image || region?.image || "";

  const harvest: Block[] = [
    { type: "heading", text: `The ${d.year} harvest is cupped and ready to sample`, size: "xl" },
    {
      type: "text",
      text: t(
        `Dear {{first_name|friend}},\n\nThe new crop is in. Our team has cupped and graded every lot, and these are the ones we are most excited about this season. Each is traceable to the washing station or to our own farm.`,
      ),
    },
    ...(heroImage ? [{ type: "image", src: heroImage, alt: star ? `Green coffee from ${star.row.name}` : "Coffee cherries at harvest", href: "", caption: "", width: "full" } as Block] : []),
    lotsTable(d, six, "New lots on the offer list"),
    { type: "text", text: t("Samples go out by courier within a week. Reply to this email or use the button above, and tell us where to send them.") },
    ...signature(d),
  ];

  const spotlight: Block[] = star
    ? [
        { type: "heading", text: `Lot of the month: ${star.row.name}`, size: "xl" },
        { type: "text", text: t(`Dear {{first_name|friend}},\n\nOne lot stood out on the cupping table this month, and we wanted you to taste it first.`) },
        { ...star.block, cta: "Request a sample", url: sampleLink(d, [star]) },
        ...(star.block.facts.length ? [{ type: "facts", items: star.block.facts.map((f) => ({ value: f.value, label: f.label })) } as Block] : []),
        { type: "quote", text: "Clean, sweet and layered. It holds up from filter to espresso.", cite: "Eset quality team" },
        { type: "button", label: "Request a sample", url: sampleLink(d, [star]), style: "solid", color: "forest" },
        ...signature(d),
      ]
    : [{ type: "heading", text: "Lot of the month", size: "xl" }, emptyCoffee(), ...signature(d)];

  const ev = d.event;
  const exhibition: Block[] = [
    { type: "heading", text: ev ? `Meet us at ${ev.name}` : "Meet us at the exhibition", size: "xl" },
    { type: "text", text: t("Dear {{first_name|friend}},\n\nWe will be there with this season’s lots on the cupping table. Book a time and we will keep a seat and your samples ready.") },
    {
      type: "event",
      eyebrow: "Exhibition",
      name: ev?.name ?? "World of Coffee",
      dates: ev?.dates ?? "",
      city: ev?.city ?? "",
      venue: ev?.venue ?? "",
      booth: "",
      text: "",
      label: "Book a meeting",
      url: d.page("/contact?type=meeting"),
    },
    ...(three.length ? [lotsTable(d, three, "On the cupping table")] : []),
    ...signature(d),
  ];

  const price: Block[] = [
    { type: "heading", text: "Updated prices for the current offer list", size: "xl" },
    { type: "text", text: t("Dear {{first_name|friend}},\n\nHere is where our offer stands this week. Prices are FOB Djibouti and held for seven days from the date of this email.") },
    lotsTable(d, six),
    { type: "text", text: t("- Minimum order: one container, or mixed lots on request\n- Samples sent within a week by courier\n- Ask us about forward contracts for the next crop") },
    { type: "button", label: "Ask for a quote", url: d.page("/contact?type=quote"), style: "solid", color: "forest" },
    ...signature(d),
  ];

  const thanks: Block[] = [
    { type: "heading", text: "Thank you for your time, {{first_name|friend}}", size: "xl" },
    { type: "text", text: t("It was a pleasure to meet you and the {{company|your team}} team. As promised, here is a short summary and what happens next.") },
    { type: "text", text: t("- We send your samples this week by courier\n- You cup them and tell us what you think\n- We hold the lots you like for 14 days") },
    ...(three.length ? [lotsTable(d, three, "The lots we talked about")] : []),
    { type: "button", label: "Ask for more samples", url: sampleLink(d, three), style: "outline", color: "forest" },
    ...signature(d),
  ];

  const newsletter: Block[] = [
    { type: "heading", text: `News from the farm, ${seasonName()} ${d.year}`, size: "xl" },
    { type: "text", text: t("Dear {{first_name|friend}},\n\nA short update from Ethiopia: what is happening in the fields, on the drying beds and on our cupping table.") },
    ...(region
      ? [
          {
            type: "columns",
            image: region.image,
            alt: `Coffee landscape in ${region.name}`,
            href: region.url,
            side: "left",
            heading: `In ${region.name} this season`,
            text: t(region.summary || "The cherries are ripening well after good rains."),
            label: "Read about the region",
            url: region.url,
          } as Block,
        ]
      : []),
    { type: "facts", items: [{ value: String(d.year - 2004), label: "years trading" }, { value: String(d.lots.length || 12), label: "lots on offer" }, { value: "1,950 m", label: "highest lot" }] },
    { type: "divider" },
    ...(three.length ? [lotsTable(d, three, "Three lots worth tasting")] : []),
    { type: "social", text: "Follow the harvest" },
    ...signature(d),
  ];

  return [
    { key: "harvest", name: "New harvest", description: "Announce new lots, with a table of what is on offer.", subject: `New-crop Ethiopian lots: samples ready`, preheader: `${six.length || "Several"} new lots, cupped and graded`, blocks: harvest },
    { key: "spotlight", name: "Single lot spotlight", description: "One lot, told well: photo, cup notes and the key figures.", subject: star ? `${star.row.name}: our lot of the month` : "Our lot of the month", preheader: star?.row.notes || "One lot stood out on the cupping table", blocks: spotlight },
    { key: "exhibition", name: "Exhibition invitation", description: "Invite buyers to meet you at a trade fair and book a time.", subject: ev ? `Meet us at ${ev.name}` : "Meet us at the exhibition", preheader: "Book a time and we will have your samples ready", blocks: exhibition },
    { key: "price", name: "Price and offer update", description: "This week’s offer list with terms and a quote button.", subject: "This week’s offer: updated prices", preheader: "FOB Djibouti, held for seven days", blocks: price },
    { key: "thanks", name: "Thank you", description: "After a meeting or after samples: summary and next steps.", subject: "Thank you, {{first_name|friend}}", preheader: "A short summary and what happens next", blocks: thanks },
    { key: "newsletter", name: "Seasonal newsletter", description: "News from the farm and regions, a few figures and lots.", subject: `News from Ethiopia, ${seasonName()} ${d.year}`, preheader: "What is happening in the fields and on the cupping table", blocks: newsletter },
    { key: "blank", name: "Blank", description: "Start with an empty email and add blocks yourself.", subject: "", preheader: "", blocks: [] },
  ];
}

function emptyCoffee(): Block {
  return { type: "coffee", image: "", eyebrow: "", title: "", notes: "", body: "", facts: [], url: "", cta: "" };
}

function seasonName() {
  const m = new Date().getMonth();
  return m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn";
}
