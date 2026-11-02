"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Copy, ImageUp, Loader2, Monitor, Plus, Smartphone, Trash2 } from "lucide-react";
import { FieldShell, Section } from "@/components/admin/form-kit";
import { Notice, relTime } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BLOCK_LABELS, emptyBlock, type Block, type BlockType } from "@/lib/email/blocks";
import { renderEmail, type RenderContext } from "@/lib/email/render";
import { LOCALE_META, LOCALES, type Locale } from "@/lib/i18n/config";
import { uploadPhoto } from "@/lib/upload-client";
import { cn } from "@/lib/utils";
import { previewAudience, requestCampaignSend, saveCampaign, sendTestCampaign, type CampaignInput, type EmailResult } from "@/server/email-actions";

// The campaign editor: settings and audience, a list of content blocks, and a
// live preview rendered in the browser by the same code that sends.

export type CoffeeOption = { id: string; label: string; block: Extract<Block, { type: "coffee" }> };
export type PreviewContext = Omit<RenderContext, "recipient" | "unsubscribeUrl" | "wrapLink" | "openPixelUrl">;
export type Draft = Omit<CampaignInput, "blocks" | "audienceTags" | "audienceLocales" | "tracking" | "audienceMatch" | "locale"> & {
  blocks: Block[];
  audienceTags: string[];
  audienceLocales: Locale[];
  audienceMatch: "any" | "all";
  locale: Locale;
  tracking: boolean;
};

type Keyed = { key: string; block: Block };
let seq = 0;
const keyed = (b: Block): Keyed => ({ key: `b${++seq}`, block: b });

const SAMPLE = { name: "Amina Haddad", company: "Harbour Roasters", email: "amina@example.com" };
const ADDABLE: BlockType[] = ["heading", "text", "image", "button", "coffee", "quote", "facts", "divider", "spacer"];

export function CampaignEditor({
  id,
  initial,
  contexts,
  coffees,
  knownTags,
  canSend,
  staffEmail,
  waiting,
}: {
  id: string | null;
  initial: Draft;
  contexts: Record<Locale, PreviewContext>;
  coffees: CoffeeOption[];
  knownTags: string[];
  canSend: boolean;
  staffEmail: string;
  waiting: { id: string; by: string; at: string; mine: boolean } | null;
}) {
  const router = useRouter();
  const [d, setD] = useState<Omit<Draft, "blocks">>(() => {
    const { blocks, ...rest } = initial;
    void blocks;
    return rest;
  });
  const [blocks, setBlocks] = useState<Keyed[]>(() => initial.blocks.map(keyed));
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [result, setResult] = useState<(EmailResult & { tone?: "good" | "neutral" }) | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const [view, setView] = useState<"desktop" | "mobile" | "text">("desktop");
  const [audience, setAudience] = useState<number | null>(null);
  const [scheduleAt, setScheduleAt] = useState("");
  const [tagText, setTagText] = useState(initial.audienceTags.join(", "));

  // The campaign name is staff-only; if left empty, the subject line stands in.
  const current: Draft = useMemo(() => ({ ...d, name: d.name.trim() || d.subject.trim(), blocks: blocks.map((b) => b.block) }), [d, blocks]);
  const dirty = JSON.stringify(current) !== saved;

  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));
  const setBlock = (key: string, patch: Partial<Block>) =>
    setBlocks((list) => list.map((b) => (b.key === key ? { ...b, block: { ...b.block, ...patch } as Block } : b)));
  const move = (i: number, dir: -1 | 1) =>
    setBlocks((list) => {
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // Live audience size.
  const audienceKey = JSON.stringify([d.audienceTags, d.audienceMatch, d.audienceLocales]);
  useEffect(() => {
    const t = setTimeout(() => {
      previewAudience({ audienceTags: d.audienceTags, audienceMatch: d.audienceMatch, audienceLocales: d.audienceLocales })
        .then(setAudience)
        .catch(() => setAudience(null));
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audienceKey]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const preview = useMemo(() => {
    const ctx = contexts[current.locale] ?? contexts.en;
    return renderEmail(
      { subject: current.subject, preheader: current.preheader, blocks: current.blocks },
      { ...ctx, recipient: SAMPLE, unsubscribeUrl: "#unsubscribe" },
    );
  }, [current, contexts]);

  const act = (key: string, fn: () => Promise<EmailResult>, after?: (r: EmailResult) => void) => {
    setBusy(key);
    setResult(null);
    start(async () => {
      try {
        const r = await fn();
        setResult(r);
        after?.(r);
      } catch {
        setResult({ ok: false, error: "Something went wrong. Please try again." });
      } finally {
        setBusy(null);
      }
    });
  };

  const save = () =>
    act("save", () => saveCampaign(id, current), (r) => {
      if (!r.ok) return;
      setSaved(JSON.stringify(current));
      if (!id && r.id) router.replace(`/admin/email/campaigns/${r.id}`);
      else router.refresh();
    });

  const requestSend = () => {
    if (dirty) return setResult({ ok: false, error: "Save the draft first, so the approver sees exactly what will be sent." });
    if (!id) return;
    const when = scheduleAt ? new Date(scheduleAt).toISOString() : null;
    const n = audience ?? 0;
    if (!window.confirm(when ? `Ask to send this to ${n} subscribers on ${new Date(scheduleAt).toLocaleString()}?` : `Ask to send this to ${n} subscribers now?`)) return;
    act("send", () => requestCampaignSend(id, when), () => router.refresh());
  };

  const insertAt = (i: number, type: BlockType) => setBlocks((list) => [...list.slice(0, i), keyed(emptyBlock(type)), ...list.slice(i)]);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Steps step={!id ? 1 : waiting ? 4 : dirty ? 1 : 2} canSend={canSend} />
      <div className="min-w-0 space-y-6">
        {waiting && (
          <Notice tone="warning">
            {waiting.mine ? "Your request" : `A request by ${waiting.by}`} to send this is waiting for approval (asked {relTime(waiting.at)}). Editing it now means the approval
            will fail and has to be asked again.{" "}
            <a href={`/admin/approvals?box=${waiting.mine ? "mine" : "waiting"}#${waiting.id}`} className="font-semibold underline">
              See the request
            </a>
          </Notice>
        )}

        <Section title="Email" description="What people see in their inbox before they open it.">
          <FieldShell label="Campaign name" name="name" hint="Only staff see this.">
            <Input id="name" value={d.name} maxLength={160} onChange={(e) => set("name", e.target.value)} placeholder="New crop 2026, March" />
          </FieldShell>
          <FieldShell label="Subject line" name="subject" hint={`${d.subject.length}/200 · keep it under ~50 characters so phones show it all. {{name|there}} adds their name.`}>
            <Input id="subject" value={d.subject} maxLength={200} onChange={(e) => set("subject", e.target.value)} placeholder="Yirgacheffe G1 washed: samples ready" />
          </FieldShell>
          <FieldShell label="Preview text" name="preheader" hint="The grey line after the subject in most inboxes.">
            <Input id="preheader" value={d.preheader} maxLength={200} onChange={(e) => set("preheader", e.target.value)} placeholder="Six new lots from Gedeo and Guji, cupped at 86+" />
          </FieldShell>
          <FieldShell label="Language of the email" name="locale" hint="Sets text direction and the footer language.">
            <select id="locale" value={d.locale} onChange={(e) => set("locale", e.target.value as Locale)} className="native-select w-full">
              {LOCALES.map((l) => (
                <option key={l} value={l}>
                  {LOCALE_META[l].label} · {LOCALE_META[l].native}
                </option>
              ))}
            </select>
          </FieldShell>
        </Section>

        <Section title="Audience" description="Who receives it. Only active (confirmed) subscribers are ever sent to.">
          <FieldShell label="Tags" name="tags" hint={knownTags.length ? `In use: ${knownTags.slice(0, 12).join(", ")}${knownTags.length > 12 ? "…" : ""}. Empty = everyone.` : "Comma separated. Empty = everyone."}>
            <Input
              id="tags"
              value={tagText}
              onChange={(e) => setTagText(e.target.value)}
              onBlur={() => set("audienceTags", [...new Set(tagText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20))}
              placeholder="buyer, middle-east"
            />
          </FieldShell>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground">Match</span>
            {(["any", "all"] as const).map((m) => (
              <Chip key={m} on={d.audienceMatch === m} onClick={() => set("audienceMatch", m)}>
                {m === "any" ? "Any of these tags" : "All of these tags"}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground">Site language</span>
            {LOCALES.map((l) => (
              <Chip
                key={l}
                on={d.audienceLocales.includes(l)}
                onClick={() => set("audienceLocales", d.audienceLocales.includes(l) ? d.audienceLocales.filter((x) => x !== l) : [...d.audienceLocales, l])}
              >
                {LOCALE_META[l].label}
              </Chip>
            ))}
            {!d.audienceLocales.length && <span className="text-muted-foreground">(all languages)</span>}
          </div>
          <p className="text-[13px]">
            Reaches <strong className="tabular-nums">{audience ?? "…"}</strong> active subscriber{audience === 1 ? "" : "s"} right now.
          </p>
          <div className="flex items-start justify-between gap-4 border-t pt-4">
            <div>
              <p className="text-[13px] font-medium">Count opens and clicks</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Stores only the first open and click time per person. No IP address, device or location.</p>
            </div>
            <Switch checked={d.tracking} onCheckedChange={(v) => set("tracking", v)} aria-label="Count opens and clicks" />
          </div>
        </Section>

        <Section title="Content" description="Build the email from blocks. Text supports **bold**, *italic*, [link](https://…) and lines starting with “- ”.">
          {blocks.length === 0 && <p className="text-xs text-muted-foreground">No blocks yet. Add one below.</p>}
          <ol className="space-y-3">
            {blocks.map((b, i) => (
              <li key={b.key} className="border bg-background">
                <div className="flex items-center gap-1 border-b px-3 py-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{BLOCK_LABELS[b.block.type].label}</span>
                  <span className="ms-auto flex items-center">
                    <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp />
                    </IconBtn>
                    <IconBtn label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown />
                    </IconBtn>
                    <IconBtn label="Duplicate" onClick={() => setBlocks((l) => [...l.slice(0, i + 1), keyed(structuredClone(b.block)), ...l.slice(i + 1)])}>
                      <Copy />
                    </IconBtn>
                    <IconBtn label="Remove" onClick={() => setBlocks((l) => l.filter((x) => x.key !== b.key))}>
                      <Trash2 />
                    </IconBtn>
                  </span>
                </div>
                <div className="space-y-3 p-3">
                  <BlockFields block={b.block} onChange={(p) => setBlock(b.key, p)} coffees={coffees} />
                </div>
              </li>
            ))}
          </ol>
          <AddBlock onAdd={(t) => insertAt(blocks.length, t)} />
        </Section>
      </div>

      <div className="min-w-0 space-y-4 xl:sticky xl:top-28 xl:self-start">
        <div className="space-y-3 border bg-card p-4">
          {result && (
            <Notice tone={result.ok ? "good" : "critical"}>
              {result.ok ? result.message : result.error}
              {result.ok && result.file && <code className="mt-1 block break-all text-[11px]">{result.file}</code>}
            </Notice>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={save} disabled={!!busy || (!dirty && !!id)}>
              {busy === "save" && <Loader2 className="animate-spin" />}
              {id ? (dirty ? "Save draft" : "Saved") : "Create draft"}
            </Button>
            <Button type="button" variant="outline" onClick={() => act("test", () => sendTestCampaign(current))} disabled={!!busy} title={`Sends to ${staffEmail}`}>
              {busy === "test" && <Loader2 className="animate-spin" />}
              Send test to me
            </Button>
          </div>
          {canSend && id && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-[13px] font-medium">Send to the list</p>
              <div className="flex flex-wrap items-center gap-2">
                <Input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} className="w-auto" aria-label="Schedule for (optional)" />
                <Button type="button" variant="secondary" onClick={requestSend} disabled={!!busy || !!waiting}>
                  {busy === "send" && <Loader2 className="animate-spin" />}
                  {scheduleAt ? "Ask to schedule" : "Ask to send now"}
                </Button>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                A second person with “Send campaigns” approves it in Approvals, then it goes out in batches. Leave the time empty to send right after approval; times
                are in your computer’s time zone.
              </p>
            </div>
          )}
          {dirty && <p className="text-[11px] text-amber-700 dark:text-amber-300">Unsaved changes.</p>}
        </div>

        <div className="border bg-card">
          <div className="flex items-center gap-1 border-b px-3 py-1.5 text-xs">
            <span className="font-semibold">Preview</span>
            <span className="text-muted-foreground">· as {SAMPLE.name}</span>
            <span className="ms-auto flex gap-1">
              <Chip on={view === "desktop"} onClick={() => setView("desktop")}>
                <Monitor className="size-3.5" /> Desktop
              </Chip>
              <Chip on={view === "mobile"} onClick={() => setView("mobile")}>
                <Smartphone className="size-3.5" /> Phone
              </Chip>
              <Chip on={view === "text"} onClick={() => setView("text")}>
                Plain text
              </Chip>
            </span>
          </div>
          <div className="border-b px-3 py-2 text-xs">
            <p className="truncate font-semibold">{preview.html.match(/<title>(.*?)<\/title>/)?.[1]?.replace(/&amp;/g, "&") || <span className="text-muted-foreground">No subject</span>}</p>
            <p className="truncate text-muted-foreground">{d.preheader || "No preview text"}</p>
          </div>
          {view === "text" ? (
            <pre className="max-h-[75vh] overflow-auto p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">{preview.text}</pre>
          ) : (
            <div className="flex justify-center bg-muted/40 p-3">
              <iframe
                title="Email preview"
                srcDoc={previewDoc(preview.html)}
                sandbox=""
                className={cn("h-[75vh] border-0 bg-white", view === "mobile" ? "w-[375px]" : "w-full max-w-[680px]")}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Block fields ----------

function BlockFields({ block, onChange, coffees }: { block: Block; onChange: (p: Partial<Block>) => void; coffees: CoffeeOption[] }) {
  switch (block.type) {
    case "heading":
      return (
        <div className="flex gap-2">
          <Input value={block.text} maxLength={200} onChange={(e) => onChange({ text: e.target.value })} placeholder="Heading" className="flex-1" aria-label="Heading" />
          <select value={block.size} onChange={(e) => onChange({ size: e.target.value as "xl" })} className="native-select w-28" aria-label="Size">
            <option value="xl">Large</option>
            <option value="lg">Medium</option>
            <option value="md">Small</option>
          </select>
        </div>
      );
    case "text":
      return (
        <>
          <Textarea value={block.text} rows={5} maxLength={8000} onChange={(e) => onChange({ text: e.target.value })} placeholder="Dear {{name|friend}}, …" aria-label="Text" />
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Personalise:</span>
            {MERGE_TAGS.map((m) => (
              <button
                key={m.tag}
                type="button"
                title={m.hint}
                onClick={() => onChange({ text: `${block.text}${block.text && !/\s$/.test(block.text) ? " " : ""}${m.tag}` })}
                className="h-6 border bg-card px-2 font-medium text-muted-foreground hover:text-foreground"
              >
                + {m.label}
              </button>
            ))}
            <span className="text-muted-foreground">· **bold**, *italic*, [link](https://…), “- ” for bullets</span>
          </div>
        </>
      );
    case "image":
      return (
        <>
          <ImageInput value={block.src} onChange={(src) => onChange({ src })} />
          <Input value={block.alt} maxLength={200} onChange={(e) => onChange({ alt: e.target.value })} placeholder="Describe the photo (shown when images are off)" aria-label="Alt text" />
          <Input value={block.href} onChange={(e) => onChange({ href: e.target.value })} placeholder="Link when clicked (optional) https://…" aria-label="Image link" />
          <Input value={block.caption} maxLength={300} onChange={(e) => onChange({ caption: e.target.value })} placeholder="Caption (optional)" aria-label="Caption" />
        </>
      );
    case "button":
      return (
        <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_7rem]">
          <Input value={block.label} maxLength={80} onChange={(e) => onChange({ label: e.target.value })} placeholder="Request samples" aria-label="Button label" />
          <Input value={block.url} onChange={(e) => onChange({ url: e.target.value })} placeholder="https://…" aria-label="Button link" />
          <select value={block.style} onChange={(e) => onChange({ style: e.target.value as "solid" })} className="native-select" aria-label="Style">
            <option value="solid">Solid</option>
            <option value="outline">Outline</option>
          </select>
        </div>
      );
    case "coffee":
      return (
        <>
          {coffees.length > 0 && (
            <select
              value=""
              onChange={(e) => {
                const c = coffees.find((x) => x.id === e.target.value);
                if (c) onChange(c.block);
              }}
              className="native-select w-full"
              aria-label="Fill from a lot on the offer list"
            >
              <option value="">Fill from a lot on the offer list…</option>
              {coffees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
          <ImageInput value={block.image} onChange={(image) => onChange({ image })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={block.eyebrow} maxLength={120} onChange={(e) => onChange({ eyebrow: e.target.value })} placeholder="Yirgacheffe · Washed · G1" aria-label="Small line above" />
            <Input value={block.title} maxLength={160} onChange={(e) => onChange({ title: e.target.value })} placeholder="Lot name" aria-label="Title" />
          </div>
          <Input value={block.notes} maxLength={300} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Jasmine, bergamot, peach" aria-label="Cup notes" />
          <Textarea value={block.body} rows={2} maxLength={1200} onChange={(e) => onChange({ body: e.target.value })} placeholder="A sentence or two about the lot (optional)" aria-label="Description" />
          <PairsInput
            items={block.facts.map((f) => ({ a: f.label, b: f.value }))}
            onChange={(items) => onChange({ facts: items.map((x) => ({ label: x.a, value: x.b })) })}
            aPlaceholder="Label (Cup score)"
            bPlaceholder="Value (87.5)"
          />
          <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr]">
            <Input value={block.url} onChange={(e) => onChange({ url: e.target.value })} placeholder="https://… (lot page)" aria-label="Link" />
            <Input value={block.cta} maxLength={60} onChange={(e) => onChange({ cta: e.target.value })} placeholder="Request a sample" aria-label="Link label" />
          </div>
        </>
      );
    case "quote":
      return (
        <>
          <Textarea value={block.text} rows={3} maxLength={1000} onChange={(e) => onChange({ text: e.target.value })} placeholder="The quote" aria-label="Quote" />
          <Input value={block.cite} maxLength={160} onChange={(e) => onChange({ cite: e.target.value })} placeholder="Name, company, city" aria-label="Who said it" />
        </>
      );
    case "facts":
      return (
        <PairsInput
          items={block.items.map((f) => ({ a: f.value, b: f.label }))}
          onChange={(items) => onChange({ items: items.map((x) => ({ value: x.a, label: x.b })) })}
          aPlaceholder="Figure (1,950 m)"
          bPlaceholder="Label (Altitude)"
        />
      );
    case "divider":
      return <p className="text-xs text-muted-foreground">A thin line.</p>;
    case "spacer":
      return (
        <select value={block.size} onChange={(e) => onChange({ size: e.target.value as "md" })} className="native-select w-40" aria-label="Space">
          <option value="sm">Small space</option>
          <option value="md">Medium space</option>
          <option value="lg">Large space</option>
        </select>
      );
  }
}

function PairsInput({ items, onChange, aPlaceholder, bPlaceholder }: { items: { a: string; b: string }[]; onChange: (items: { a: string; b: string }[]) => void; aPlaceholder: string; bPlaceholder: string }) {
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex gap-2">
          <Input value={it.a} maxLength={60} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} placeholder={aPlaceholder} aria-label={aPlaceholder} />
          <Input value={it.b} maxLength={60} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, b: e.target.value } : x)))} placeholder={bPlaceholder} aria-label={bPlaceholder} />
          <IconBtn label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Trash2 />
          </IconBtn>
        </div>
      ))}
      {items.length < 4 && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...items, { a: "", b: "" }])}>
          <Plus /> Add
        </Button>
      )}
    </div>
  );
}

function ImageInput({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Image address https://… (or upload)" aria-label="Image address" />
        <Button type="button" variant="outline" onClick={() => ref.current?.click()} disabled={progress != null}>
          {progress != null ? <Loader2 className="animate-spin" /> : <ImageUp />}
          {progress != null ? `${Math.round(progress * 100)}%` : "Upload"}
        </Button>
        <input
          ref={ref}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setError(null);
            setProgress(0);
            try {
              const r = await uploadPhoto(f, setProgress);
              // Email-friendly size: 1200 px wide covers 2× screens at 600 px.
              onChange(r.url.replace("/upload/", "/upload/f_jpg,q_auto,w_1200,c_limit/"));
            } catch (err) {
              setError(err instanceof Error ? err.message : "Upload failed.");
            } finally {
              setProgress(null);
            }
          }}
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function AddBlock({ onAdd }: { onAdd: (t: BlockType) => void }) {
  return (
    <div className="border-t pt-4">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Add a block to the end of the email</p>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {ADDABLE.map((t) => (
          <button key={t} type="button" onClick={() => onAdd(t)} className="border bg-card px-3 py-2 text-start transition-colors hover:border-primary">
            <span className="block text-xs font-semibold">+ {BLOCK_LABELS[t].label}</span>
            <span className="block text-[11px] leading-snug text-muted-foreground">{BLOCK_LABELS[t].hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const MERGE_TAGS = [
  { tag: "{{first_name|friend}}", label: "Their first name", hint: "Their first name, or “friend” if we don’t know it" },
  { tag: "{{company|your team}}", label: "Their company", hint: "Their company, or “your team” if we don’t know it" },
];

// Links in the preview must not navigate the frame (the sandbox blocks the new
// tab that target=_blank asks for, so a click simply does nothing).
const previewDoc = (html: string) => html.replace(/<head([^>]*)>/i, '<head$1><base target="_blank">');

const STEPS = [
  { n: 1, title: "Write", text: "Fill in subject, audience and blocks. The preview on the right is exactly what people get." },
  { n: 2, title: "Save & test", text: "Create the draft, then “Send test to me” to see it in your own inbox." },
  { n: 3, title: "Ask to send", text: "Send now or pick a time. Nothing goes out yet." },
  { n: 4, title: "Approval", text: "A second person approves it in Approvals. Then it sends in batches and the report fills in." },
];

function Steps({ step, canSend }: { step: number; canSend: boolean }) {
  return (
    <ol className="grid gap-px border bg-border sm:grid-cols-4 xl:col-span-2">
      {STEPS.map((s) => (
        <li key={s.n} className={cn("bg-card px-3 py-2.5", s.n === step && "bg-primary/10")}>
          <p className={cn("text-xs font-semibold", s.n === step ? "text-primary" : s.n < step ? "text-muted-foreground line-through" : "")}>
            {s.n}. {s.title}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
            {s.n === 3 && !canSend ? "Someone with “Send campaigns” permission asks to send it." : s.text}
          </p>
        </li>
      ))}
    </ol>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1 border px-2.5 text-xs font-medium transition-colors",
        on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 [&_svg]:size-3.5" onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      {children}
    </Button>
  );
}
