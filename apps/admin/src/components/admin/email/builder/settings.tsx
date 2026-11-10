"use client";

import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import { LinkPicker } from "@/components/admin/rich/link-picker";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BACKGROUNDS, BLOCK_LABELS, type Block, type BlockOf, type Look } from "@eset/shared/email/blocks";
import { pageUrl, youtubeId, type LinkOptions } from "@eset/shared/email/links";
import { BG, BUTTON_COLORS } from "@eset/shared/email/render";
import type { EventPick, LotPick, PersonPick } from "@eset/shared/email/templates";
import { Field, ImageField, PairsInput, Segmented, Swatches } from "./parts";

// The right-hand "Settings" panel for the selected block: friendly controls
// only (swatches, sizes, pickers). Typing the words happens on the email.

export type SettingsData = {
  links: LinkOptions;
  locale: string;
  uploads: boolean;
  lots: LotPick[];
  people: PersonPick[];
  events: EventPick[];
  social: { label: string; url: string }[];
};

type Set = (patch: Partial<Block>) => void;

const TYPED_ON_EMAIL: Partial<Record<Block["type"], string>> = {
  heading: "Click the heading on the email to change its words.",
  text: "Click the text on the email to type. Select words for bold, italic, a link, a list or their name.",
  button: "Click the button on the email to change its words.",
  quote: "Click the quote on the email to change it.",
  columns: "Click the heading and text on the email to type.",
};

export function BlockSettings({ block, onChange, d }: { block: Block; onChange: Set; d: SettingsData }) {
  const hint = TYPED_ON_EMAIL[block.type];
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold">{BLOCK_LABELS[block.type].label}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{hint ?? BLOCK_LABELS[block.type].hint}</p>
      </div>
      <Specific block={block} onChange={onChange} d={d} />
      {block.type !== "spacer" && <LookControls block={block} onChange={onChange} />}
    </div>
  );
}

function LookControls({ block, onChange }: { block: Block; onChange: Set }) {
  const look: Look = block.look ?? {};
  const setLook = (patch: Partial<Look>) => onChange({ look: { ...look, ...patch } } as Partial<Block>);
  const alignable = ["heading", "text", "image", "button", "quote", "facts", "signature", "social"].includes(block.type);
  return (
    <div className="space-y-4 border-t pt-4">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Look</p>
      {alignable && (
        <Field label="Line up">
          <Segmented
            label="Line up"
            value={look.align ?? (block.type === "social" ? "center" : "left")}
            onChange={(align) => setLook({ align })}
            options={[
              { value: "left", label: <AlignLeft />, title: "Left" },
              { value: "center", label: <AlignCenter />, title: "Centre" },
              { value: "right", label: <AlignRight />, title: "Right" },
            ]}
          />
        </Field>
      )}
      <Field label="Background" hint={look.bg === "forest" ? "Text turns light so it stays readable." : undefined}>
        <Swatches label="Background" value={look.bg ?? "none"} onChange={(bg) => setLook({ bg })} options={BACKGROUNDS.map((k) => ({ value: k, label: BG[k].label, color: BG[k].color }))} />
      </Field>
      <Field label="Space around it">
        <Segmented
          label="Space around it"
          value={look.space ?? "md"}
          onChange={(space) => setLook({ space })}
          options={[
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium" },
            { value: "lg", label: "Large" },
          ]}
        />
      </Field>
    </div>
  );
}

function LinkField({ label, value, onChange, d, optional, hint }: { label: string; value: string; onChange: (v: string) => void; d: SettingsData; optional?: boolean; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <LinkPicker links={d.links} locale={d.locale} value={value} onChange={onChange} optional={optional} />
    </Field>
  );
}

function Text({ label, value, onChange, max = 200, placeholder, hint, area }: { label: string; value: string; onChange: (v: string) => void; max?: number; placeholder?: string; hint?: string; area?: boolean }) {
  return (
    <Field label={label} hint={hint}>
      {area ? (
        <Textarea value={value} maxLength={max} rows={3} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
      ) : (
        <Input value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} className="h-8 text-sm" />
      )}
    </Field>
  );
}

const samplesFor = (d: SettingsData, codes: string[]) => pageUrl(d.links, d.locale, `/contact?type=sample${codes.length ? `&lot=${codes.map(encodeURIComponent).join(",")}` : ""}`);

function Specific({ block: b, onChange, d }: { block: Block; onChange: Set; d: SettingsData }) {
  switch (b.type) {
    case "heading":
      return (
        <Field label="Size">
          <Segmented
            label="Size"
            value={b.size}
            onChange={(size) => onChange({ size })}
            options={[
              { value: "xl", label: "Large" },
              { value: "lg", label: "Medium" },
              { value: "md", label: "Small" },
            ]}
          />
        </Field>
      );
    case "text":
    case "quote":
    case "divider":
      return null;
    case "spacer":
      return (
        <Field label="How much space">
          <Segmented
            label="How much space"
            value={b.size}
            onChange={(size) => onChange({ size })}
            options={[
              { value: "sm", label: "Small" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Large" },
            ]}
          />
        </Field>
      );
    case "image":
      return (
        <>
          <ImageField value={b.src} onChange={(src) => onChange({ src })} uploads={d.uploads} />
          <Text label="Describe the photo" value={b.alt} onChange={(alt) => onChange({ alt })} placeholder="Ripe red cherries on a branch" hint="Shown when the email hides pictures, and read aloud to blind readers." />
          <Text label="Caption under the photo (optional)" value={b.caption} max={300} onChange={(caption) => onChange({ caption })} />
          <Field label="Width">
            <Segmented
              label="Width"
              value={b.width ?? "full"}
              onChange={(width) => onChange({ width })}
              options={[
                { value: "full", label: "Full" },
                { value: "large", label: "Large" },
                { value: "medium", label: "Half" },
                { value: "small", label: "Small" },
              ]}
            />
          </Field>
          <LinkField label="When someone clicks the photo" value={b.href} onChange={(href) => onChange({ href })} d={d} optional />
        </>
      );
    case "button":
      return (
        <>
          <LinkField label="Where the button goes" value={b.url} onChange={(url) => onChange({ url })} d={d} />
          <Field label="Style">
            <Segmented
              label="Style"
              value={b.style}
              onChange={(style) => onChange({ style })}
              options={[
                { value: "solid", label: "Filled" },
                { value: "outline", label: "Outline" },
              ]}
            />
          </Field>
          <Field label="Colour">
            <Swatches label="Button colour" value={b.color ?? "forest"} onChange={(color) => onChange({ color })} options={(Object.keys(BUTTON_COLORS) as (keyof typeof BUTTON_COLORS)[]).map((k) => ({ value: k, label: BUTTON_COLORS[k].label, color: BUTTON_COLORS[k].bg }))} />
          </Field>
        </>
      );
    case "coffee":
      return <CoffeeSettings b={b} onChange={onChange} d={d} />;
    case "facts":
      return (
        <Field label="Figures" hint="Up to four. For example 1,950 m with “Altitude” under it.">
          <PairsInput items={b.items.map((f) => ({ a: f.value, b: f.label }))} onChange={(items) => onChange({ items: items.map((x) => ({ value: x.a, label: x.b })) })} a="Figure" b="Label under it" />
        </Field>
      );
    case "columns":
      return (
        <>
          <ImageField value={b.image} onChange={(image) => onChange({ image })} uploads={d.uploads} />
          <Text label="Describe the photo" value={b.alt} onChange={(alt) => onChange({ alt })} placeholder="Drying beds at the washing station" />
          <Field label="Photo on the">
            <Segmented
              label="Photo side"
              value={b.side}
              onChange={(side) => onChange({ side })}
              options={[
                { value: "left", label: "Left" },
                { value: "right", label: "Right" },
              ]}
            />
          </Field>
          <LinkField label="When someone clicks the photo" value={b.href} onChange={(href) => onChange({ href })} d={d} optional />
          <Text label="Button under the text (optional)" value={b.label} max={80} onChange={(label) => onChange({ label })} placeholder="Read more" />
          {b.label.trim() && <LinkField label="Where the button goes" value={b.url} onChange={(url) => onChange({ url })} d={d} />}
        </>
      );
    case "lots":
      return <LotsSettings b={b} onChange={onChange} d={d} />;
    case "event":
      return (
        <>
          {d.events.length > 0 && (
            <Field label="Fill in from the Journal" hint="Copies the name, dates and city of an exhibition post.">
              <select
                className="native-select w-full"
                value=""
                aria-label="Fill in from the Journal"
                onChange={(e) => {
                  const ev = d.events.find((x) => x.id === e.target.value);
                  if (ev) onChange({ name: ev.name, dates: ev.dates, city: ev.city, venue: ev.venue });
                }}
              >
                <option value="">Choose an exhibition…</option>
                {d.events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name} {ev.dates ? `(${ev.dates})` : ""}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Text label="Small line above" value={b.eyebrow} max={60} onChange={(eyebrow) => onChange({ eyebrow })} placeholder="Exhibition" />
          <Text label="Name of the event" value={b.name} max={160} onChange={(name) => onChange({ name })} placeholder="World of Coffee Dubai" />
          <Text label="Dates" value={b.dates} max={80} onChange={(dates) => onChange({ dates })} placeholder="12–14 February 2027" />
          <div className="grid grid-cols-2 gap-2">
            <Text label="City" value={b.city} max={80} onChange={(city) => onChange({ city })} placeholder="Dubai" />
            <Text label="Booth" value={b.booth} max={40} onChange={(booth) => onChange({ booth })} placeholder="Hall 2, B14" />
          </div>
          <Text label="Venue" value={b.venue} max={160} onChange={(venue) => onChange({ venue })} placeholder="Dubai World Trade Centre" />
          <Text label="A few words (optional)" value={b.text} max={600} area onChange={(text) => onChange({ text })} placeholder="Come and cup this season’s lots with us." />
          <Text label="Button" value={b.label} max={80} onChange={(label) => onChange({ label })} placeholder="Book a meeting" />
          {b.label.trim() && <LinkField label="Where the button goes" value={b.url} onChange={(url) => onChange({ url })} d={d} />}
        </>
      );
    case "signature":
      return (
        <>
          {d.people.length > 0 && (
            <Field label="Choose from the team">
              <select
                className="native-select w-full"
                value=""
                aria-label="Choose from the team"
                onChange={(e) => {
                  const m = d.people.find((x) => x.id === e.target.value);
                  if (m) onChange({ name: m.name, role: m.role, phone: m.phone, whatsapp: m.whatsapp || b.whatsapp, email: m.email || b.email, photo: m.photo });
                }}
              >
                <option value="">Choose a person…</option>
                {d.people.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.role ? `, ${m.role}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <ImageField value={b.photo} onChange={(photo) => onChange({ photo })} uploads={d.uploads} label="Photo (optional)" />
          <Text label="Name" value={b.name} max={120} onChange={(name) => onChange({ name })} />
          <Text label="Role" value={b.role} max={120} onChange={(role) => onChange({ role })} placeholder="Export manager" />
          <Text label="Phone" value={b.phone} max={40} onChange={(phone) => onChange({ phone })} placeholder="+251 …" />
          <Text label="WhatsApp" value={b.whatsapp} max={40} onChange={(whatsapp) => onChange({ whatsapp })} placeholder="+251 …" hint="With the country code. Opens a chat when tapped." />
          <Text label="Email" value={b.email} max={200} onChange={(email) => onChange({ email })} placeholder={d.links.email} />
        </>
      );
    case "social":
      return (
        <>
          <Text label="Line above the links (optional)" value={b.text} max={120} onChange={(text) => onChange({ text })} />
          <div className="border bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
            {d.social.length ? (
              <>
                Shows: <span className="font-medium text-foreground">{d.social.map((s) => s.label).join(", ")}</span>.
              </>
            ) : (
              "No social links are set up yet."
            )}{" "}
            These come from{" "}
            <a href="/admin/settings" target="_blank" className="font-medium text-primary underline">
              Settings
            </a>
            , so every email stays up to date.
          </div>
        </>
      );
    case "video":
      return (
        <>
          <Field label="Video link" hint="Copy the address of the video on YouTube (or Vimeo, Instagram…) and paste it here.">
            <Input
              value={b.url}
              aria-label="Video link"
              className="h-8 text-sm"
              placeholder="youtube.com/watch?v=…"
              onChange={(e) => {
                const v = e.target.value.trim();
                const url = v && !/^https?:\/\//i.test(v) ? `https://${v}` : v;
                const id = youtubeId(url);
                onChange({ url, ...(id && (!b.image || /img\.youtube\.com/.test(b.image)) ? { image: `https://img.youtube.com/vi/${id}/hqdefault.jpg` } : {}) });
              }}
            />
          </Field>
          <ImageField value={b.image} onChange={(image) => onChange({ image })} uploads={d.uploads} label="Picture shown in the email" />
          {youtubeId(b.url) && <p className="-mt-3 text-[11px] text-muted-foreground">The picture was taken from YouTube. You can replace it with your own.</p>}
          <Text label="Words on the play bar" value={b.caption} max={200} onChange={(caption) => onChange({ caption })} placeholder="Watch the video" />
          <Text label="Describe the picture" value={b.alt} onChange={(alt) => onChange({ alt })} placeholder="Our team at the washing station" />
        </>
      );
  }
}

function CoffeeSettings({ b, onChange, d }: { b: BlockOf<"coffee">; onChange: Set; d: SettingsData }) {
  return (
    <>
      {d.lots.length > 0 && (
        <Field label="Lot" hint="Fills in the photo, notes and facts from the offer list. You can change them below.">
          <select
            className="native-select w-full"
            value={d.lots.find((l) => l.block.title === b.title)?.id ?? ""}
            aria-label="Lot"
            onChange={(e) => {
              const l = d.lots.find((x) => x.id === e.target.value);
              if (l) onChange({ ...l.block, cta: b.cta || l.block.cta });
            }}
          >
            <option value="">Choose a lot…</option>
            {d.lots.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <ImageField value={b.image} onChange={(image) => onChange({ image })} uploads={d.uploads} />
      <Text label="Small line above" value={b.eyebrow} max={120} onChange={(eyebrow) => onChange({ eyebrow })} placeholder="Yirgacheffe · Washed · G1" />
      <Text label="Name" value={b.title} max={160} onChange={(title) => onChange({ title })} />
      <Text label="Cup notes" value={b.notes} max={300} onChange={(notes) => onChange({ notes })} placeholder="Jasmine, bergamot, peach" />
      <Text label="A sentence or two (optional)" value={b.body} max={1200} area onChange={(body) => onChange({ body })} />
      <Field label="Facts">
        <PairsInput items={b.facts.map((f) => ({ a: f.label, b: f.value }))} onChange={(items) => onChange({ facts: items.map((x) => ({ label: x.a, value: x.b })) })} a="Label (Cup score)" b="Value (87.5)" />
      </Field>
      <Text label="Button" value={b.cta} max={60} onChange={(cta) => onChange({ cta })} placeholder="Request a sample" />
      {b.cta.trim() && <LinkField label="Where the button goes" value={b.url} onChange={(url) => onChange({ url })} d={d} />}
    </>
  );
}

function LotsSettings({ b, onChange, d }: { b: BlockOf<"lots">; onChange: Set; d: SettingsData }) {
  const codes = b.rows.map((r) => r.lotCode);
  // Keep the "Request samples" link in step with the lots in the table, unless staff pointed it elsewhere.
  const autoLink = !b.url || /\/contact\?type=sample/.test(b.url);
  const toggle = (l: (typeof d.lots)[number]) => {
    const rows = codes.includes(l.row.lotCode) ? b.rows.filter((r) => r.lotCode !== l.row.lotCode) : [...b.rows, l.row].slice(0, 12);
    onChange({ rows, ...(autoLink ? { url: samplesFor(d, rows.map((r) => r.lotCode)) } : {}) });
  };
  return (
    <>
      <Text label="Title above the table (optional)" value={b.title} max={160} onChange={(title) => onChange({ title })} placeholder="New lots on the offer list" />
      <Field label={`Lots in the table (${b.rows.length} of up to 12)`} hint="Details come from the offer list, the way the website shows them.">
        {d.lots.length === 0 ? (
          <p className="text-xs text-muted-foreground">There are no published lots on the offer list yet.</p>
        ) : (
          <ul className="max-h-72 divide-y overflow-y-auto border">
            {d.lots.map((l) => (
              <li key={l.id}>
                <label className="flex cursor-pointer items-start gap-2 px-2.5 py-2 text-xs hover:bg-muted/50">
                  <input type="checkbox" className="mt-0.5" checked={codes.includes(l.row.lotCode)} onChange={() => toggle(l)} />
                  <span className="min-w-0">
                    <span className="block font-medium">{l.row.name}</span>
                    <span className="block text-[11px] text-muted-foreground">
                      {[l.row.lotCode, l.row.region, l.row.process, l.row.grade].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </Field>
      <Text label="Button under the table" value={b.label} max={80} onChange={(label) => onChange({ label })} placeholder="Request samples" />
      {b.label.trim() && <LinkField label="Where the button goes" value={b.url} onChange={(url) => onChange({ url })} d={d} hint={autoLink ? "Opens the sample form with these lots already ticked." : undefined} />}
    </>
  );
}
