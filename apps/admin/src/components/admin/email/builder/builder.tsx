"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, CircleAlert, Info, Loader2, Monitor, Moon, PencilLine, Plus, Redo2, Smartphone, TextQuote, Undo2 } from "lucide-react";
import { Notice, relTime } from "@/components/admin/kit";
import { RichEditor } from "@/components/admin/rich/rich-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { emptyBlock, type Block, type BlockType } from "@eset/shared/email/blocks";
import { checkEmail, type Check as CheckItem } from "@eset/shared/email/checks";
import { pageUrl, type LinkOptions } from "@eset/shared/email/links";
import { mergeTags, renderEmail, type RenderContext } from "@eset/shared/email/render";
import type { EventPick, LotPick, PersonPick } from "@eset/shared/email/templates";
import { LOCALE_META, LOCALES, type Locale } from "@eset/shared/i18n/config";
import { cn } from "@/lib/utils";
import {
  autosaveCampaign,
  createEmailGroup,
  previewAudience,
  requestCampaignSend,
  saveEmailTemplate,
  sendTestCampaign,
  type CampaignInput,
  type EmailResult,
} from "@/server/email-actions";
import { Canvas, type Keyed } from "./canvas";
import { BlockPicker } from "./parts";
import { SafePreview } from "./preview";
import { BlockSettings } from "./settings";

// The visual email builder. The email is the editing surface; the panel on
// the right holds the selected block's settings, the audience, and the
// checks and send steps. Drafts save themselves; Ctrl+Z undoes.

export type PreviewContext = Omit<RenderContext, "recipient" | "unsubscribeUrl" | "wrapLink" | "openPixelUrl">;
export type Group = { key: string; label: string; count: number };
export type Draft = {
  name: string;
  subject: string;
  preheader: string;
  blocks: Block[];
  locale: Locale;
  audienceTags: string[];
  audienceMatch: "any" | "all";
  audienceLocales: Locale[];
  tracking: boolean;
};

export type BuilderData = {
  contexts: Record<Locale, PreviewContext>;
  lots: LotPick[];
  links: LinkOptions;
  people: PersonPick[];
  events: EventPick[];
  groups: Group[];
  localeCounts: Record<string, number>;
  sender: { name: string; address: string };
};

type Meta = Omit<Draft, "blocks">;
type State = { meta: Meta; blocks: Keyed[] };

let seq = 0;
const keyed = (b: Block): Keyed => ({ key: `b${++seq}`, block: b });
const SAMPLE = { name: "Amina Haddad", company: "Harbour Roasters", email: "amina@example.com" };

// ---------- Undo / redo ----------

function useHistory(initial: () => State) {
  const [h, setH] = useState(() => ({ past: [] as State[], present: initial(), future: [] as State[], tag: "", at: 0 }));
  /** Changes with the same tag within a second count as one step (typing a word is one undo). */
  const set = useCallback((fn: (s: State) => State, tag = "") => {
    const now = performance.now();
    setH((x) => {
      const next = fn(x.present);
      if (next === x.present) return x;
      const merge = !!tag && tag === x.tag && now - x.at < 1000;
      return { past: merge ? x.past : [...x.past.slice(-99), x.present], present: next, future: [], tag, at: now };
    });
  }, []);
  const undo = useCallback(() => setH((x) => (x.past.length ? { past: x.past.slice(0, -1), present: x.past[x.past.length - 1], future: [x.present, ...x.future], tag: "", at: 0 } : x)), []);
  const redo = useCallback(() => setH((x) => (x.future.length ? { past: [...x.past, x.present], present: x.future[0], future: x.future.slice(1), tag: "", at: 0 } : x)), []);
  return { state: h.present, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}

// ---------- Builder ----------

type Tab = "block" | "audience" | "send";
type View = "edit" | "desktop" | "phone" | "dark" | "text";

export function EmailBuilder({
  id,
  initial,
  data,
  canSend,
  staffEmail,
  waiting,
  uploads,
}: {
  id: string;
  initial: Draft;
  data: BuilderData;
  canSend: boolean;
  staffEmail: string;
  waiting: { id: string; by: string; at: string; mine: boolean } | null;
  uploads: boolean;
}) {
  const router = useRouter();
  const hist = useHistory(() => {
    const { blocks, ...meta } = initial;
    // Stable keys for the first render, so the server and browser HTML match.
    return { meta, blocks: blocks.map((b, i) => ({ key: `s${i}`, block: b })) };
  });
  const { meta, blocks } = hist.state;
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("block");
  const [view, setView] = useState<View>("edit");
  const [picker, setPicker] = useState<number | null>(null);
  const [groups, setGroups] = useState(data.groups);

  const current: Draft = useMemo(() => ({ ...meta, name: meta.name.trim() || meta.subject.trim() || "Untitled campaign", blocks: blocks.map((b) => b.block) }), [meta, blocks]);
  const json = JSON.stringify(current);

  // ----- Autosave -----
  const [savedJson, setSavedJson] = useState(json);
  const [save, setSave] = useState<{ saving: boolean; at: number | null; error: string | null }>({ saving: false, at: null, error: null });
  const latest = useRef({ current, json });
  useEffect(() => {
    latest.current = { current, json };
  });
  const dirty = json !== savedJson;
  const saveNow = useCallback(async () => {
    const { current: c, json: j } = latest.current;
    setSave((s) => ({ ...s, saving: true }));
    try {
      const r = await autosaveCampaign(id, c as CampaignInput);
      if (r.ok) {
        setSavedJson(j);
        setSave({ saving: false, at: Date.now(), error: null });
        return true;
      }
      setSave((s) => ({ ...s, saving: false, error: r.error }));
    } catch {
      setSave((s) => ({ ...s, saving: false, error: "Couldn’t reach the server. Your changes are kept here; it will try again." }));
    }
    return false;
  }, [id]);
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(saveNow, 1500);
    return () => clearTimeout(t);
  }, [json, dirty, saveNow]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  // "Saved · just now" stays truthful as time passes.
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  // ----- Edits -----
  const setMeta = <K extends keyof Meta>(k: K, v: Meta[K]) => hist.set((s) => ({ ...s, meta: { ...s.meta, [k]: v } }), `meta.${k}`);
  const setBlock = (key: string, patch: Partial<Block>) =>
    hist.set((s) => ({ ...s, blocks: s.blocks.map((b) => (b.key === key ? { ...b, block: { ...b.block, ...patch } as Block } : b)) }), `block.${key}.${Object.keys(patch).join(",")}`);
  const move = (from: number, to: number) =>
    hist.set((s) => {
      if (to < 0 || to >= s.blocks.length || from === to) return s;
      const next = [...s.blocks];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x);
      return { ...s, blocks: next };
    });
  const insert = (index: number, type: BlockType) => {
    const k = keyed(withDefaults(emptyBlock(type), data, meta.locale));
    hist.set((s) => ({ ...s, blocks: [...s.blocks.slice(0, index), k, ...s.blocks.slice(index)] }));
    setSelected(k.key);
    setTab("block");
    setPicker(null);
    // Put the cursor in it so typing can start straight away.
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-block="${k.key}"]`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.querySelector<HTMLElement>(".ProseMirror")?.focus();
    }, 60);
  };
  const duplicate = (key: string) =>
    hist.set((s) => {
      const i = s.blocks.findIndex((b) => b.key === key);
      return i < 0 ? s : { ...s, blocks: [...s.blocks.slice(0, i + 1), keyed(structuredClone(s.blocks[i].block)), ...s.blocks.slice(i + 1)] };
    });
  const remove = (key: string) => {
    hist.set((s) => ({ ...s, blocks: s.blocks.filter((b) => b.key !== key) }));
    if (selected === key) setSelected(null);
  };

  // Ctrl+Z / Ctrl+Shift+Z for the whole email; inside a text box the text box's own undo runs first.
  const { undo, redo } = hist;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      if (!(e.ctrlKey || e.metaKey)) {
        if (e.key === "Escape") setSelected(null);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ----- Audience size -----
  const [audience, setAudience] = useState<number | null>(null);
  const audienceKey = JSON.stringify([meta.audienceTags, meta.audienceMatch, meta.audienceLocales]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      const [audienceTags, audienceMatch, audienceLocales] = JSON.parse(audienceKey) as [string[], "any" | "all", string[]];
      previewAudience({ audienceTags, audienceMatch, audienceLocales })
        .then((n) => live && setAudience(n))
        .catch(() => live && setAudience(null));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [audienceKey]);

  // ----- Rendering (the same code that sends) -----
  const ctx: RenderContext = useMemo(() => ({ ...(data.contexts[meta.locale] ?? data.contexts.en), recipient: SAMPLE, unsubscribeUrl: "#unsubscribe" }), [data.contexts, meta.locale]);
  const rendered = useMemo(() => renderEmail({ subject: current.subject, preheader: current.preheader, blocks: current.blocks }, ctx), [current, ctx]);
  const checks = useMemo(() => checkEmail({ subject: current.subject, preheader: current.preheader, blocks: current.blocks, html: rendered.html, audience }, data.links), [current, rendered.html, audience, data.links]);
  const problems = checks.filter((c) => c.level === "problem").length;

  const selectBlock = (key: string | null) => {
    setSelected(key);
    if (key) setTab("block");
  };
  const sel = blocks.find((b) => b.key === selected) ?? null;

  // ----- Actions -----
  const [result, setResult] = useState<EmailResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tested, setTested] = useState(false);
  const [, start] = useTransition();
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

  const step = waiting ? 4 : tested ? 3 : current.subject && current.blocks.length ? 2 : 1;

  return (
    <div className="space-y-4">
      <Steps step={step} canSend={canSend} />
      {waiting && (
        <Notice tone="warning">
          {waiting.mine ? "Your request" : `A request by ${waiting.by}`} to send this is waiting for approval (asked {relTime(waiting.at)}). Changing the email now means it has to be approved
          again.{" "}
          <a href={`/admin/approvals?box=${waiting.mine ? "mine" : "waiting"}#${waiting.id}`} className="font-semibold underline">
            See the request
          </a>
        </Notice>
      )}

      {/* Toolbar */}
      <div className="sticky top-14 z-30 flex flex-wrap items-center gap-2 border bg-card px-2 py-1.5 lg:top-16">
        <div role="tablist" aria-label="Show" className="flex flex-wrap gap-1">
          <ViewBtn on={view === "edit"} onClick={() => setView("edit")} icon={<PencilLine />}>
            Edit
          </ViewBtn>
          <span className="mx-1 self-center text-[11px] text-muted-foreground">Preview:</span>
          <ViewBtn on={view === "desktop"} onClick={() => setView("desktop")} icon={<Monitor />}>
            Computer
          </ViewBtn>
          <ViewBtn on={view === "phone"} onClick={() => setView("phone")} icon={<Smartphone />}>
            Phone
          </ViewBtn>
          <ViewBtn on={view === "dark"} onClick={() => setView("dark")} icon={<Moon />}>
            Dark mode
          </ViewBtn>
          <ViewBtn on={view === "text"} onClick={() => setView("text")} icon={<TextQuote />}>
            Text only
          </ViewBtn>
        </div>
        <span className="mx-1 h-5 w-px bg-border" />
        <Button type="button" variant="ghost" size="icon" className="size-8" onClick={hist.undo} disabled={!hist.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
          <Undo2 />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-8" onClick={hist.redo} disabled={!hist.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
          <Redo2 />
        </Button>
        <span className="ms-auto flex items-center gap-1.5 text-[11px] text-muted-foreground" role="status" aria-live="polite">
          {save.error ? (
            <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300" title={save.error}>
              <CircleAlert className="size-3.5" /> Not saved: {save.error}
            </span>
          ) : save.saving ? (
            <>
              <Loader2 className="size-3.5 animate-spin" /> Saving…
            </>
          ) : dirty ? (
            "Saving soon…"
          ) : (
            <>
              <Check className="size-3.5 text-positive" /> Saved{save.at ? ` · ${relTime(new Date(save.at).toISOString())}` : ""}
            </>
          )}
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-3">
          <InboxCard
            sender={data.sender.name}
            subject={meta.subject}
            preheader={meta.preheader}
            onSubject={(v) => setMeta("subject", v)}
            onPreheader={(v) => setMeta("preheader", v)}
            dir={ctx.dir}
          />
          {view === "edit" ? (
            <div className="border">
              <Canvas
                blocks={blocks}
                ctx={ctx}
                selected={selected}
                links={data.links}
                locale={meta.locale}
                onSelect={selectBlock}
                onChange={setBlock}
                onMove={move}
                onDuplicate={duplicate}
                onDelete={remove}
                onInsert={(i) => setPicker(i)}
              />
            </div>
          ) : view === "text" ? (
            <div className="border bg-card">
              <p className="border-b px-3 py-2 text-[11px] text-muted-foreground">Some email programs show only this text version. It is sent together with the designed email.</p>
              <pre className="max-h-[78vh] overflow-auto p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">{rendered.text}</pre>
            </div>
          ) : (
            <div className="border">
              <p className="border-b bg-card px-3 py-2 text-[11px] text-muted-foreground">
                Exactly what {SAMPLE.name} of {SAMPLE.company} would see{view === "dark" ? " with dark mode on" : view === "phone" ? " on a phone" : ""}. Clicking a button here shows where it goes.
              </p>
              <SafePreview html={rendered.html} mode={view} links={data.links} />
            </div>
          )}
        </div>

        <aside className="min-w-0 xl:sticky xl:top-32 xl:max-h-[calc(100vh-9rem)] xl:self-start xl:overflow-y-auto">
          <div className="border bg-card">
            <div role="tablist" aria-label="Panel" className="grid grid-cols-3 border-b text-xs">
              <TabBtn on={tab === "block"} onClick={() => setTab("block")}>
                Settings
              </TabBtn>
              <TabBtn on={tab === "audience"} onClick={() => setTab("audience")}>
                Who gets it
              </TabBtn>
              <TabBtn on={tab === "send"} onClick={() => setTab("send")}>
                Check &amp; send
                {problems > 0 && <span className="ms-1 inline-flex min-w-4 justify-center bg-amber-500 px-1 text-[10px] font-semibold text-white">{problems}</span>}
              </TabBtn>
            </div>
            <div className="p-4">
              {tab === "block" &&
                (sel ? (
                  <BlockSettings
                    key={sel.key}
                    block={sel.block}
                    onChange={(patch) => setBlock(sel.key, patch)}
                    d={{ links: data.links, locale: meta.locale, uploads, lots: data.lots, people: data.people, events: data.events, social: ctx.social ?? [] }}
                  />
                ) : (
                  <div className="space-y-3 text-xs text-muted-foreground">
                    <p className="text-sm font-semibold text-foreground">Click any part of the email to change it</p>
                    <p>Type straight into headings and text. Select words to make them bold, add a link or put in the reader’s name.</p>
                    <p>Use the “+” between parts of the email to add photos, lots, an event and more. Drag the handle on the left of a part to move it.</p>
                    <Button type="button" size="sm" variant="outline" onClick={() => setPicker(blocks.length)}>
                      <Plus /> Add something
                    </Button>
                    <div className="border-t pt-3">
                      <label htmlFor="cname" className="text-[13px] font-medium text-foreground">
                        Name for this campaign
                      </label>
                      <Input id="cname" value={meta.name} maxLength={160} onChange={(e) => setMeta("name", e.target.value)} placeholder={meta.subject || "New lots, November"} className="mt-1.5 h-8 text-sm" />
                      <p className="mt-1 text-[11px]">Only staff see this, in the list of campaigns.</p>
                    </div>
                  </div>
                ))}
              {tab === "audience" && (
                <Audience
                  meta={meta}
                  set={setMeta}
                  groups={groups}
                  onGroupCreated={(g) => {
                    setGroups((list) => (list.some((x) => x.key === g.key) ? list : [...list, g]));
                    setMeta("audienceTags", [...new Set([...meta.audienceTags, g.key])]);
                  }}
                  localeCounts={data.localeCounts}
                  audience={audience}
                />
              )}
              {tab === "send" && (
                <SendPanel
                  checks={checks}
                  onPick={(i) => {
                    const k = blocks[i]?.key;
                    if (!k) return;
                    setView("edit");
                    selectBlock(k);
                    setTimeout(() => document.querySelector(`[data-block="${k}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
                  }}
                  result={result}
                  busy={busy}
                  staffEmail={staffEmail}
                  canSend={canSend}
                  waiting={!!waiting}
                  audience={audience}
                  problems={problems}
                  onTest={() => act("test", () => sendTestCampaign(current as CampaignInput), (r) => r.ok && setTested(true))}
                  onAsk={(when) =>
                    act(
                      "send",
                      async () => {
                        if (dirty && !(await saveNow())) return { ok: false, error: "The latest changes couldn’t be saved, so nothing was asked. Try again in a moment." };
                        return requestCampaignSend(id, when);
                      },
                      () => router.refresh(),
                    )
                  }
                  onSaveTemplate={(name) => act("template", () => saveEmailTemplate({ name, subject: current.subject, preheader: current.preheader, blocks: current.blocks as CampaignInput["blocks"] }))}
                  defaultName={current.name}
                />
              )}
            </div>
          </div>
        </aside>
      </div>

      <BlockPicker open={picker != null} onOpenChange={(o) => !o && setPicker(null)} onPick={(t) => picker != null && insert(picker, t)} />
    </div>
  );
}

/** New blocks start useful: buttons already go somewhere sensible, the contact person is filled in. */
function withDefaults(b: Block, data: BuilderData, locale: string): Block {
  const page = (path: string) => pageUrl(data.links, locale, path);
  switch (b.type) {
    case "button":
      return { ...b, url: page("/contact?type=sample") };
    case "event":
      return { ...b, url: page("/contact?type=meeting") };
    case "lots":
      return { ...b, url: page("/contact?type=sample") };
    case "signature": {
      const p = data.people.find((x) => x.email || x.photo) ?? data.people[0];
      return p ? { ...b, name: p.name, role: p.role, phone: p.phone, email: p.email || data.links.email, photo: p.photo, whatsapp: data.links.whatsapp } : { ...b, email: data.links.email, whatsapp: data.links.whatsapp };
    }
    default:
      return b;
  }
}

// ---------- Inbox line ----------

function InboxCard({ sender, subject, preheader, onSubject, onPreheader, dir }: { sender: string; subject: string; preheader: string; onSubject: (v: string) => void; onPreheader: (v: string) => void; dir: "ltr" | "rtl" }) {
  const shown = mergeTags(subject, SAMPLE);
  const tips: { tone: "ok" | "warn"; text: string }[] = [];
  if (!subject.trim()) tips.push({ tone: "warn", text: "Write a subject: it is the first thing people read." });
  else if (shown.length > 60) tips.push({ tone: "warn", text: `${shown.length} characters. Phones cut it after about 40 to 50, so put the important words first.` });
  else tips.push({ tone: "ok", text: `${shown.length} characters: a good length.` });
  if (/\b[A-Z]{4,}\b/.test(subject)) tips.push({ tone: "warn", text: "Avoid writing whole words in capitals. It reads as shouting." });
  if (!preheader.trim()) tips.push({ tone: "warn", text: "Add preview text to tell people why to open it." });
  return (
    <div className="border bg-card">
      <div className="flex items-start gap-3 px-3 py-2.5" dir={dir}>
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center bg-[#124234] font-serif text-base text-white">
          {sender.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 text-[13px]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold">{sender}</span>
            <span className="shrink-0 text-[11px] text-muted-foreground">How it looks in the inbox</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="w-24 shrink-0 text-[11px] text-muted-foreground">Subject</span>
            <RichEditor mode="line" merge ariaLabel="Subject line" placeholder="Click to write the subject" value={subject} onChange={onSubject} className="min-w-0 flex-1 font-semibold" />
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="w-24 shrink-0 text-[11px] text-muted-foreground">Preview text</span>
            <RichEditor mode="line" merge ariaLabel="Preview text" placeholder="A short line shown after the subject" value={preheader} onChange={onPreheader} className="min-w-0 flex-1 text-muted-foreground" />
          </div>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t px-3 py-1.5 text-[11px]">
        {tips.map((t) => (
          <li key={t.text} className={cn("flex items-center gap-1", t.tone === "warn" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
            {t.tone === "warn" ? <Info className="size-3" /> : <Check className="size-3" />}
            {t.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Who gets it ----------

function Audience({
  meta,
  set,
  groups,
  onGroupCreated,
  localeCounts,
  audience,
}: {
  meta: Meta;
  set: <K extends keyof Meta>(k: K, v: Meta[K]) => void;
  groups: Group[];
  onGroupCreated: (g: Group) => void;
  localeCounts: Record<string, number>;
  audience: number | null;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const total = Object.values(localeCounts).reduce((a, n) => a + n, 0);
  const everyone = meta.audienceTags.length === 0;
  const toggle = (key: string) => set("audienceTags", meta.audienceTags.includes(key) ? meta.audienceTags.filter((t) => t !== key) : [...meta.audienceTags, key]);
  const toggleLang = (l: Locale) => set("audienceLocales", meta.audienceLocales.includes(l) ? meta.audienceLocales.filter((x) => x !== l) : [...meta.audienceLocales, l]);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold">Who gets this email?</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">Only people who confirmed they want our emails are ever sent to.</p>
      </div>
      <fieldset className="space-y-1.5">
        <Tick checked={everyone} onChange={() => set("audienceTags", [])}>
          Everyone who is subscribed <Count n={total} />
        </Tick>
        <p className="pt-1 text-[11px] text-muted-foreground">or only people in these groups:</p>
        {groups.map((g) => (
          <Tick key={g.key} checked={meta.audienceTags.includes(g.key)} onChange={() => toggle(g.key)}>
            {g.label} <Count n={g.count} />
          </Tick>
        ))}
        {!groups.length && <p className="text-[11px] text-muted-foreground">No groups yet.</p>}
        {adding ? (
          <form
            className="flex gap-1.5 pt-1"
            onSubmit={(e) => {
              e.preventDefault();
              setErr(null);
              start(async () => {
                const r = await createEmailGroup(name);
                if (!r.ok) return setErr(r.error);
                onGroupCreated({ key: r.id!, label: name.trim(), count: groups.find((g) => g.key === r.id)?.count ?? 0 });
                setName("");
                setAdding(false);
              });
            }}
          >
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Roasters in Korea" maxLength={60} className="h-8 text-sm" aria-label="Name of the new group" />
            <Button type="submit" size="sm" disabled={!name.trim() || pending}>
              {pending && <Loader2 className="animate-spin" />}
              Create
            </Button>
          </form>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus /> New group
          </Button>
        )}
        {err && <p className="text-[11px] text-destructive">{err}</p>}
        {adding && <p className="text-[11px] text-muted-foreground">Put people in the group on the Subscribers page.</p>}
      </fieldset>

      {meta.audienceTags.length > 1 && (
        <fieldset className="space-y-1.5">
          <legend className="mb-1 text-[13px] font-medium">With more than one group ticked, send to</legend>
          <Tick radio checked={meta.audienceMatch === "any"} onChange={() => set("audienceMatch", "any")}>
            people in <strong>any</strong> of these groups
          </Tick>
          <Tick radio checked={meta.audienceMatch === "all"} onChange={() => set("audienceMatch", "all")}>
            only people in <strong>all</strong> of them
          </Tick>
        </fieldset>
      )}

      <fieldset className="space-y-1.5">
        <legend className="mb-1 text-[13px] font-medium">Language they chose on our website</legend>
        <Tick checked={meta.audienceLocales.length === 0} onChange={() => set("audienceLocales", [])}>
          Any language
        </Tick>
        {LOCALES.map((l) => (
          <Tick key={l} checked={meta.audienceLocales.includes(l)} onChange={() => toggleLang(l)}>
            {LOCALE_META[l].label} <Count n={localeCounts[l] ?? 0} />
          </Tick>
        ))}
      </fieldset>

      <p className="border-y py-3 text-[13px]">
        This email will go to <strong className="tabular-nums">{audience ?? "…"}</strong> {audience === 1 ? "person" : "people"}.
      </p>

      <div className="space-y-1.5">
        <label htmlFor="elocale" className="text-[13px] font-medium">
          The email is written in
        </label>
        <select id="elocale" value={meta.locale} onChange={(e) => set("locale", e.target.value as Locale)} className="native-select w-full">
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {LOCALE_META[l].label} · {LOCALE_META[l].native}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-muted-foreground">Sets the footer’s language{meta.locale === "ar" ? " and runs the email right to left" : ""}. Links to our pages open in this language.</p>
      </div>

      <div className="flex items-start justify-between gap-4 border-t pt-4">
        <div>
          <p className="text-[13px] font-medium">Count opens and clicks</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Only when someone first opened and clicked. No location or device.</p>
        </div>
        <Switch checked={meta.tracking} onCheckedChange={(v) => set("tracking", v)} aria-label="Count opens and clicks" />
      </div>
    </div>
  );
}

function Tick({ checked, onChange, children, radio }: { checked: boolean; onChange: () => void; children: React.ReactNode; radio?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px]">
      <input type={radio ? "radio" : "checkbox"} checked={checked} onChange={onChange} className="size-3.5 accent-[#124234]" />
      <span>{children}</span>
    </label>
  );
}

const Count = ({ n }: { n: number }) => <span className="text-muted-foreground tabular-nums">({n})</span>;

// ---------- Check & send ----------

function SendPanel({
  checks,
  onPick,
  result,
  busy,
  staffEmail,
  canSend,
  waiting,
  audience,
  problems,
  onTest,
  onAsk,
  onSaveTemplate,
  defaultName,
}: {
  checks: CheckItem[];
  onPick: (i: number) => void;
  result: EmailResult | null;
  busy: string | null;
  staffEmail: string;
  canSend: boolean;
  waiting: boolean;
  audience: number | null;
  problems: number;
  onTest: () => void;
  onAsk: (when: string | null) => void;
  onSaveTemplate: (name: string) => void;
  defaultName: string;
}) {
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [tplName, setTplName] = useState<string | null>(null);
  return (
    <div className="space-y-5">
      <section>
        <p className="text-sm font-semibold">Check before sending</p>
        <ul className="mt-2 space-y-1.5">
          {checks.map((c, i) => (
            <li key={i} className="flex items-start gap-2 text-xs leading-snug">
              <span aria-hidden className={cn("mt-0.5 shrink-0", c.level === "problem" ? "text-amber-600" : c.level === "tip" ? "text-sky-600" : "text-positive")}>
                {c.level === "problem" ? <CircleAlert className="size-3.5" /> : c.level === "tip" ? <Info className="size-3.5" /> : <Check className="size-3.5" />}
              </span>
              {c.block != null ? (
                <button type="button" onClick={() => onPick(c.block!)} className="text-start hover:underline">
                  {c.text}
                </button>
              ) : (
                <span>{c.text}</span>
              )}
            </li>
          ))}
        </ul>
        {problems === 0 && <p className="mt-2 text-xs font-medium text-positive">Nothing to fix. It is ready to test.</p>}
      </section>

      {result && (
        <Notice tone={result.ok ? "good" : "critical"}>
          {result.ok ? result.message : result.error}
          {result.ok && result.file && <code className="mt-1 block text-[11px] break-all">{result.file}</code>}
        </Notice>
      )}

      <section className="space-y-2 border-t pt-4">
        <p className="text-sm font-semibold">Send a test</p>
        <p className="text-[11px] text-muted-foreground">Sends this email to you ({staffEmail}) so you can see it in your own inbox.</p>
        <Button type="button" variant="outline" size="sm" onClick={onTest} disabled={!!busy}>
          {busy === "test" && <Loader2 className="animate-spin" />}
          Send a test to me
        </Button>
      </section>

      <section className="space-y-2 border-t pt-4">
        <p className="text-sm font-semibold">Send it to {audience ?? "…"} {audience === 1 ? "person" : "people"}</p>
        {canSend ? (
          <>
            <div className="space-y-1.5">
              <Tick radio checked={when === "now"} onChange={() => setWhen("now")}>
                As soon as it is approved
              </Tick>
              <Tick radio checked={when === "later"} onChange={() => setWhen("later")}>
                At a time I choose
              </Tick>
              {when === "later" && <Input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="h-8 w-auto text-sm" aria-label="Date and time to send" />}
            </div>
            <Button
              type="button"
              size="sm"
              disabled={!!busy || waiting || (when === "later" && !at)}
              onClick={() => {
                const iso = when === "later" && at ? new Date(at).toISOString() : null;
                const n = audience ?? 0;
                const msg = problems ? `There ${problems === 1 ? "is 1 problem" : `are ${problems} problems`} in the check list. Ask to send it to ${n} people anyway?` : `Ask to send this to ${n} people${iso ? ` on ${new Date(at).toLocaleString()}` : ""}?`;
                if (window.confirm(msg)) onAsk(iso);
              }}
            >
              {busy === "send" && <Loader2 className="animate-spin" />}
              Ask to send
            </Button>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {waiting ? "A request is already waiting for approval. " : ""}Nothing goes out yet: a second person with “Send campaigns” approves it under Approvals, then it is sent in batches.
              Times are in your computer’s time zone.
            </p>
          </>
        ) : (
          <p className="text-[11px] text-muted-foreground">Someone with the “Send campaigns” permission asks to send it. Your draft is saved, so they will find it in Campaigns.</p>
        )}
      </section>

      <section className="space-y-2 border-t pt-4">
        <p className="text-sm font-semibold">Use this design again</p>
        {tplName == null ? (
          <>
            <p className="text-[11px] text-muted-foreground">Saves the layout and words as a starting point for future campaigns.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => setTplName(defaultName)}>
              Save as my template
            </Button>
          </>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              onSaveTemplate(tplName);
              setTplName(null);
            }}
          >
            <Input autoFocus value={tplName} onChange={(e) => setTplName(e.target.value)} maxLength={120} className="h-8 text-sm" aria-label="Name of the template" />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={!tplName.trim() || !!busy}>
                {busy === "template" && <Loader2 className="animate-spin" />}
                Save template
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setTplName(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

// ---------- Small pieces ----------

const STEPS = [
  { n: 1, title: "Write", text: "Click the email to type. Add parts with “+”." },
  { n: 2, title: "Save & test", text: "It saves by itself. Send a test to see it in your inbox." },
  { n: 3, title: "Ask to send", text: "Now or at a time you choose. Nothing goes out yet." },
  { n: 4, title: "Approval", text: "A second person approves it. Then it is sent in batches." },
];

function Steps({ step, canSend }: { step: number; canSend: boolean }) {
  return (
    <ol className="grid gap-px border bg-border sm:grid-cols-4">
      {STEPS.map((s) => (
        <li key={s.n} className={cn("bg-card px-3 py-2", s.n === step && "bg-primary/10")} aria-current={s.n === step ? "step" : undefined}>
          <p className={cn("text-xs font-semibold", s.n === step ? "text-primary" : s.n < step ? "text-muted-foreground" : "")}>
            {s.n < step ? "✓ " : `${s.n}. `}
            {s.title}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{s.n === 3 && !canSend ? "Someone with “Send campaigns” asks to send it." : s.text}</p>
        </li>
      ))}
    </ol>
  );
}

function ViewBtn({ on, onClick, icon, children }: { on: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={cn("inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium [&_svg]:size-3.5", on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
    >
      {icon}
      {children}
    </button>
  );
}

function TabBtn({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="tab" aria-selected={on} onClick={onClick} className={cn("relative px-2 py-2.5 font-medium", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
      {children}
      {on && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
    </button>
  );
}
