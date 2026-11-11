"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useActionState, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Link2, Loader2, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@eset/ui/button";
import { Input } from "@eset/ui/input";
import { Switch } from "@eset/ui/switch";
import { Textarea } from "@eset/ui/textarea";
import { LOCALE_META, LOCALES, type Locale, type Localized } from "@eset/core/i18n/config";
import { cn } from "@eset/ui/utils";
import { plainToRich, richToParagraphs, type RichDoc } from "@eset/core/email/rich";
import dynamic from "next/dynamic";

// The text editor is large; only pages that show a long-text field download it.
const RichEditor = dynamic(() => import("./rich/rich-editor").then((m) => m.RichEditor), {
  ssr: false,
  loading: () => <div className="rich-edit" aria-busy="true" />,
});
import { uploadPhoto } from "@/lib/upload-client";
import type { ActionResult, SaveState } from "@/server/content-actions";
import { Notice, relTime } from "./kit";
import { useCan } from "./staff-context";

// Building blocks for every content editor in the admin. Inputs are plain
// named form fields, so a whole editor posts as one FormData to a server action.

const IssuesContext = createContext<Record<string, string>>({});
const DirtyContext = createContext<() => void>(() => {});

/** For fields whose value lives in state (photos, switches): tell the form something changed. */
export const useMarkDirty = () => useContext(DirtyContext);

import type { WaitingChange } from "@eset/core/types/admin";
export type { WaitingChange };

export function ContentForm({
  action,
  id,
  listHref,
  children,
  aside,
  waiting,
  perm = "content.edit",
}: {
  action: (s: SaveState, f: FormData) => Promise<SaveState>;
  id?: string;
  /** List page, used by Cancel. */
  listHref: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
  /** A change to this item already waiting for approval. */
  waiting?: WaitingChange | null;
  /** Permission needed to send changes; without it the form is read-only. */
  perm?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const allowed = useCan(perm);
  // A refused or failed save comes back as a message on the form instead of an error page.
  const [state, formAction, pending] = useActionState(async (prev: SaveState, f: FormData): Promise<SaveState> => {
    try {
      return await action(prev, f);
    } catch (err) {
      if (typeof (err as { digest?: unknown })?.digest === "string" && (err as { digest: string }).digest.startsWith("NEXT_")) throw err;
      return { error: "This wasn’t sent. You may not have permission to change this; your roles are on your account page." };
    }
  }, undefined);
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty && !pending && allowed);

  // Report each result once: a toast, and on problems jump to the first marked field.
  const [seen, setSeen] = useState<SaveState>(undefined);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setDirty(false);
  }
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.pending ? "Sent for approval" : "Saved", { description: state.pending ? "It goes live once a second person approves it." : undefined });
    else if (state.error) toast.error(state.error);
    else if (state.issues) {
      toast.error("Some fields need attention", { description: "They are marked in red." });
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [state]);

  const submitLabel = pending ? "Sending…" : "Send for approval";
  const markDirty = useCallback(() => setDirty(true), []);
  const leave = () => {
    if (dirty && !window.confirm("You have unsaved changes. Leave this page without sending them?")) return;
    setDirty(false);
    router.push(listHref);
  };

  return (
    <IssuesContext.Provider value={state?.issues ?? {}}>
      <DirtyContext.Provider value={markDirty}>
        {waiting && (
          <Notice tone="warning" className="mb-6">
            {waiting.mine ? "Your change" : `A change by ${waiting.by}`} to this is waiting for approval (asked {relTime(waiting.at)}).{" "}
            {waiting.mine ? "Saving again replaces it with the new version." : "It needs a decision before anyone else can change this."}{" "}
            <Link href={`/admin/approvals?box=${waiting.mine ? "mine" : "waiting"}#${waiting.id}`} className="font-semibold underline">
              See the request
            </Link>
          </Notice>
        )}
        <form
          ref={formRef}
          action={formAction}
          onInput={() => setDirty(true)}
          onChange={() => setDirty(true)}
          className="grid gap-6 pb-20 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pb-0"
        >
          {id && <input type="hidden" name="id" value={id} />}
          <div className="min-w-0 space-y-6">{children}</div>
          <div className="space-y-6">
            <div className="space-y-4 border bg-card p-4 lg:sticky lg:top-28">
              {aside}
              <div className={cn("space-y-3", aside ? "border-t pt-4" : undefined)}>
                {state?.ok && state.pending && !dirty ? (
                  <div role="status" className="border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-100">
                    <p className="font-semibold">Waiting for a second person</p>
                    <p className="mt-1 leading-relaxed">{state.message} You can follow it under Approvals → My requests.</p>
                    <Link href="/admin/approvals?box=mine" className="mt-2 inline-block font-semibold underline">
                      Open my requests ›
                    </Link>
                  </div>
                ) : state?.ok && !dirty ? (
                  <Notice tone="good">{state.message ?? "Saved."}</Notice>
                ) : null}
                {state?.error && <Notice tone="critical">{state.error}</Notice>}
                {!allowed && <Notice tone="neutral">You can look at this but not change it. Ask an owner if you need to make changes.</Notice>}
                {dirty && !pending && allowed && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                    <span aria-hidden className="size-1.5 rounded-full bg-amber-500" /> Unsaved changes
                  </p>
                )}
                <div className="hidden gap-2 lg:flex">
                  <Button type="submit" disabled={pending || !allowed} className="flex-1">
                    {pending && <Loader2 className="animate-spin" />}
                    {submitLabel}
                  </Button>
                  <Button type="button" variant="outline" onClick={leave}>
                    {state?.ok && !dirty ? "Back" : "Cancel"}
                  </Button>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Changes to the website go live after a second person approves them in Approvals.
                </p>
              </div>
            </div>
          </div>
          {/* Phones: the actions stay in reach at the bottom of the screen. */}
          <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t bg-card px-4 py-2.5 lg:hidden">
            <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
              {!allowed ? "View only" : dirty ? "Unsaved changes" : state?.ok && state.pending ? "Waiting for approval" : "No changes yet"}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={leave}>
              {state?.ok && !dirty ? "Back" : "Cancel"}
            </Button>
            <Button type="submit" size="sm" disabled={pending || !allowed}>
              {pending && <Loader2 className="animate-spin" />}
              {submitLabel}
            </Button>
          </div>
        </form>
      </DirtyContext.Provider>
    </IssuesContext.Provider>
  );
}

/**
 * Warns before leaving a form with unsaved changes: closing or reloading the
 * tab (the browser's own prompt) and clicking any in-app link (a confirm).
 */
export function useUnsavedGuard(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.href.startsWith("mailto:")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      if (!window.confirm("You have unsaved changes. Leave this page without sending them?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
}

export function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>}
      </header>
      <div className="space-y-5 p-4">{children}</div>
    </section>
  );
}

function useIssue(name: string) {
  const issues = useContext(IssuesContext);
  return issues[name] ?? issues[`${name}.en`];
}

export function FieldShell({
  label,
  hint,
  name,
  children,
  className,
}: {
  label: string;
  hint?: string;
  name: string;
  children: React.ReactNode;
  className?: string;
}) {
  const issue = useIssue(name);
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={name} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {issue ? <p className="text-xs text-destructive">{issue}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TextField({
  label,
  hint,
  name,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; name: string }) {
  const issue = useIssue(name);
  return (
    <FieldShell label={label} hint={hint} name={name} className={className}>
      <Input id={name} name={name} aria-invalid={!!issue || undefined} {...props} />
    </FieldShell>
  );
}

export function AreaField({
  label,
  hint,
  name,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; name: string }) {
  return (
    <FieldShell label={label} hint={hint} name={name} className={className}>
      <Textarea id={name} name={name} {...props} />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  name,
  options,
  defaultValue,
  className,
}: {
  label: string;
  hint?: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  className?: string;
}) {
  return (
    <FieldShell label={label} hint={hint} name={name} className={className}>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="native-select w-full outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function SwitchField({ label, hint, name, defaultChecked }: { label: string; hint?: string; name: string; defaultChecked?: boolean }) {
  const [on, setOn] = useState(!!defaultChecked);
  const markDirty = useMarkDirty();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch
        checked={on}
        onCheckedChange={(v) => {
          setOn(v);
          markDirty();
        }}
        aria-label={label}
      />
      <input type="hidden" name={name} value={on ? "true" : "false"} />
    </div>
  );
}

/** One text value in four languages, with tabs. English is required. */
export function LocalizedField({
  label,
  hint,
  name,
  value,
  multiline = false,
  rows = 4,
  placeholder,
}: {
  label: string;
  hint?: string;
  name: string;
  value?: Localized | null;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  const [tab, setTab] = useState<Locale>("en");
  const [vals, setVals] = useState<Localized>(value ?? {});
  const issue = useIssue(name);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label className="text-[13px] font-medium">{label}</label>
        <div className="flex border" role="tablist">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={tab === l}
              onClick={() => setTab(l)}
              title={LOCALE_META[l].label}
              className={cn(
                "relative px-2 py-0.5 text-[11px] font-semibold uppercase transition-colors",
                tab === l ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {l}
              {l !== "en" && (
                <span className={cn("absolute -end-0.5 -top-0.5 size-1.5 rounded-full", vals[l]?.trim() ? "bg-positive" : "bg-transparent")} />
              )}
            </button>
          ))}
        </div>
      </div>
      {multiline ? (
        <ParagraphsByLocale name={name} tab={tab} vals={vals} setVals={setVals} rows={rows} placeholder={placeholder} invalid={!!issue} label={label} />
      ) : null}
      {!multiline && LOCALES.map((l) => {
        const common = {
          name: `${name}.${l}`,
          value: vals[l] ?? "",
          dir: LOCALE_META[l].dir,
          lang: LOCALE_META[l].htmlLang,
          placeholder: l === "en" ? placeholder : vals.en ? `${vals.en.slice(0, 80)}${vals.en.length > 80 ? "…" : ""}` : placeholder,
          className: tab === l ? "" : "hidden",
          "aria-invalid": (l === "en" && !!issue) || undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setVals((v) => ({ ...v, [l]: e.target.value })),
        };
        return <Input key={l} {...common} />;
      })}
      {issue ? (
        <p className="text-xs text-destructive">{issue}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {tab === "en" ? (hint ?? "English is required; other languages fall back to it.") : `Leave empty to show the English text.`}
          {multiline && <span className="block">Press Enter to start a new paragraph.</span>}
        </p>
      )}
    </div>
  );
}

/** Image URLs (Cloudinary uploads or pasted links), with reorder and remove. */
export function ImagesField({
  label,
  hint,
  name,
  value,
  max = 10,
  uploads,
  firstLabel = "Main",
}: {
  label: string;
  hint?: string;
  name: string;
  value: string[];
  max?: number;
  uploads: boolean;
  /** Badge on the first photo when there can be several. */
  firstLabel?: string;
}) {
  const [urls, setUrlsState] = useState<string[]>(value);
  const markDirty = useMarkDirty();
  const setUrls: typeof setUrlsState = (v) => {
    setUrlsState(v);
    markDirty();
  };
  const [paste, setPaste] = useState("");
  const [showLink, setShowLink] = useState(!uploads);
  const [queue, setQueue] = useState<{ id: number; name: string; progress: number }[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const full = urls.length + queue.length >= max;

  const add = (u: string) => setUrls((prev) => (prev.includes(u) ? prev : [...prev, u].slice(0, max)));
  const move = (i: number, d: -1 | 1) =>
    setUrls((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // Each file uploads on its own (in parallel) with its own progress bar; the
  // Cloudinary URL is added to the list as soon as that file finishes.
  const onFiles = (files: FileList | File[] | null) => {
    if (!files) return;
    const picked = [...files].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, max - urls.length - queue.length));
    if (fileRef.current) fileRef.current.value = "";
    for (const file of picked) {
      const id = Date.now() + Math.random();
      setQueue((q) => [...q, { id, name: file.name, progress: 0 }]);
      uploadPhoto(file, (p) => setQueue((q) => q.map((x) => (x.id === id ? { ...x, progress: p } : x))))
        .then((r) => add(r.url))
        .catch((e: Error) => toast.error(e.message))
        .finally(() => setQueue((q) => q.filter((x) => x.id !== id)));
    }
  };

  const addLink = () => {
    const raw = paste.trim();
    const u = raw && !/^https?:\/\//i.test(raw) ? `https://${raw}` : raw;
    if (!/^https?:\/\/[^\s/]+\.[^\s]+/.test(u)) return;
    add(u);
    setPaste("");
  };

  return (
    <div className="space-y-2">
      <p className="text-[13px] font-medium">{label}</p>
      <input type="hidden" name={name} value={JSON.stringify(urls)} />

      {(urls.length > 0 || queue.length > 0) && (
        <ul className={cn("grid gap-3", max === 1 ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-3")}>
          {urls.map((u, i) => (
            <li key={u} className="group relative overflow-hidden border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary URLs */}
              <img src={u.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_480/")} alt="" className={cn("w-full object-cover", max === 1 ? "aspect-[16/9]" : "aspect-[4/3]")} />
              {i === 0 && max > 1 && <span className="absolute start-2 top-2 bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">{firstLabel}</span>}
              <div className="absolute end-1.5 top-1.5 flex gap-1">
                {max > 1 && (
                  <>
                    <IconBtn label="Move earlier" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="size-3.5" />
                    </IconBtn>
                    <IconBtn label="Move later" onClick={() => move(i, 1)} disabled={i === urls.length - 1}>
                      <ArrowDown className="size-3.5" />
                    </IconBtn>
                  </>
                )}
                <IconBtn label="Remove" onClick={() => setUrls((p) => p.filter((x) => x !== u))}>
                  <X className="size-3.5" />
                </IconBtn>
              </div>
            </li>
          ))}
          {queue.map((q) => (
            <li
              key={q.id}
              className={cn("flex flex-col justify-end border border-dashed bg-muted/50 p-3", max === 1 ? "aspect-[16/9]" : "aspect-[4/3]")}
            >
              <p className="truncate text-xs text-muted-foreground">{q.name}</p>
              <div className="mt-2 h-1 overflow-hidden bg-border">
                <div className="h-full bg-primary transition-[width]" style={{ width: `${Math.round(q.progress * 100)}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                {q.progress < 1 ? `Uploading ${Math.round(q.progress * 100)}%` : "Processing…"}
              </p>
            </li>
          ))}
        </ul>
      )}

      {!full && uploads && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), fileRef.current?.click())}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-dashed px-4 py-8 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            dragging ? "border-primary bg-primary/5" : "hover:border-foreground/30 hover:bg-muted/40",
          )}
        >
          <input ref={fileRef} type="file" accept="image/*" multiple={max > 1} hidden onChange={(e) => onFiles(e.target.files)} />
          <Upload aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm">
            {dragging ? (
              <span className="font-medium text-primary">Drop to upload</span>
            ) : (
              <>
                Drag {max > 1 ? "photos" : "a photo"} here, or <span className="font-medium text-primary underline underline-offset-2">choose from this computer</span>
              </>
            )}
          </p>
          <p className="text-xs text-muted-foreground">JPG, PNG or WebP · large photos are resized automatically</p>
        </div>
      )}

      {!full && !uploads && (
        <p className="border border-dashed bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
          Uploading from this computer needs Cloudinary to be connected (CLOUDINARY_URL). Until then, paste a link to an image.
        </p>
      )}

      {!full &&
        (showLink ? (
          <div className="flex gap-2">
            <Input
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder="Paste a link to a photo"
              aria-label="Image link"
              className="h-8 min-w-0 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
            />
            <Button type="button" variant="outline" size="sm" disabled={!paste.trim()} onClick={addLink}>
              <Link2 /> Add link
            </Button>
          </div>
        ) : (
          <button type="button" onClick={() => setShowLink(true)} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
            Use an image link instead
          </button>
        ))}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function IconBtn({ label, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      title={label}
      className="flex size-7 items-center justify-center bg-black/60 text-white hover:bg-black/80 disabled:opacity-40"
      {...props}
    >
      {children}
      <span className="sr-only">{label}</span>
    </button>
  );
}

/** Delete with a confirm step. Deleting also needs a second person’s approval. */
export function DeleteButton({ action, what }: { action: () => Promise<ActionResult>; listHref?: string; what: string }) {
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const allowed = useCan("content.edit");
  if (!allowed) return null;
  if (result?.ok) return <Notice>{result.message}</Notice>;
  if (!confirm)
    return (
      <Button type="button" variant="ghost" size="sm" className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirm(true)}>
        <Trash2 /> Delete {what}
      </Button>
    );
  return (
    <div className="space-y-2 bg-destructive/5 p-3">
      <p className="text-xs">Ask to delete this {what}? Once someone approves, it is removed for good.</p>
      {result && !result.ok && <Notice tone="critical">{result.error}</Notice>}
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          className="bg-destructive/10 text-destructive hover:bg-destructive/20"
          disabled={pending}
          onClick={() =>
            start(async () => {
              try {
                setResult(await action());
              } catch {
                setResult({ ok: false, error: "Could not send the request. Please try again." });
              }
            })
          }
        >
          {pending && <Loader2 className="animate-spin" />} Ask to delete
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setConfirm(false)}>
          Keep
        </Button>
      </div>
    </div>
  );
}

// ---------- Long text without syntax ----------

/**
 * A multi-line text in four languages, typed like in a word processor: Enter
 * starts a new paragraph. Saved as the website expects it (paragraphs
 * separated by a blank line), so the public pages show it exactly as before.
 */
function ParagraphsByLocale({
  name,
  tab,
  vals,
  setVals,
  rows,
  placeholder,
  invalid,
  label,
}: {
  name: string;
  tab: Locale;
  vals: Localized;
  setVals: React.Dispatch<React.SetStateAction<Localized>>;
  rows: number;
  placeholder?: string;
  invalid: boolean;
  label: string;
}) {
  const markDirty = useMarkDirty();
  // The editor's own document per language is the source of truth while typing, so empty lines never jump.
  const [docs, setDocs] = useState<Partial<Record<Locale, RichDoc>>>({});
  const doc = docs[tab] ?? plainToRich(vals[tab]);
  return (
    <div className={cn("rich-field", invalid && "[&_.rich-edit]:border-destructive")} style={{ ["--rich-min" as string]: `${Math.max(2, rows) * 1.6 + 1}em` }}>
      {LOCALES.map((l) => (
        <input key={l} type="hidden" name={`${name}.${l}`} value={vals[l] ?? ""} />
      ))}
      <RichEditor
        key={tab}
        mode="rich"
        formatting={false}
        ariaLabel={`${label} (${LOCALE_META[tab].label})`}
        dir={LOCALE_META[tab].dir}
        lang={LOCALE_META[tab].htmlLang}
        placeholder={tab === "en" ? placeholder : vals.en ? `${vals.en.slice(0, 80)}${vals.en.length > 80 ? "…" : ""}` : placeholder}
        value={doc}
        onChange={(d) => {
          setDocs((x) => ({ ...x, [tab]: d }));
          setVals((v) => ({ ...v, [tab]: richToParagraphs(d) }));
          markDirty();
        }}
      />
    </div>
  );
}

// ---------- Web address of a page ----------

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

/**
 * The page's web address, made from its English name automatically. Hidden
 * behind "Web address (advanced)"; once a page exists its address stays, so
 * links people saved keep working.
 */
export function SlugField({ from, defaultValue, path, name = "slug" }: { from: string; defaultValue?: string | null; path: string; name?: string }) {
  const issue = useIssue(name);
  const [custom, setCustom] = useState(defaultValue ?? "");
  const [auto, setAuto] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const markDirty = useMarkDirty();
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const read = () => {
      const el = form.elements.namedItem(from) as HTMLInputElement | null;
      setAuto(slugify(el?.value ?? ""));
    };
    read();
    form.addEventListener("input", read);
    return () => form.removeEventListener("input", read);
  }, [from]);
  const slug = custom || auto;
  const host = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.esetcoffee.com").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return (
    <div ref={ref} className="space-y-1.5">
      <input type="hidden" name={name} value={custom} />
      <p className="text-xs text-muted-foreground">
        Web address:{" "}
        <span className="font-medium break-all text-foreground">
          {host}/en{path}
          {slug || "…"}
        </span>
        {!defaultValue && !custom && <span> (made from the name)</span>}
      </p>
      {open || issue ? (
        <div className="space-y-1.5 border bg-muted/30 p-3">
          <label htmlFor={name} className="text-[13px] font-medium">
            Web address (advanced)
          </label>
          <Input
            id={name}
            value={custom}
            placeholder={auto}
            aria-invalid={!!issue || undefined}
            onChange={(e) => {
              setCustom(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-/, ""));
              markDirty();
            }}
          />
          {issue ? (
            <p className="text-xs text-destructive">{issue}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {defaultValue ? "Changing it breaks links people have saved or shared. Usually leave it as it is." : "Leave empty to use the name. Small letters, numbers and dashes only."}
            </p>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
          Change the web address (advanced)
        </button>
      )}
    </div>
  );
}

/** A link to another website. Accepts "linkedin.com/…" and adds the https:// part itself. */
export function WebAddressField({ label, hint, name, defaultValue, placeholder, className }: { label: string; hint?: string; name: string; defaultValue?: string; placeholder?: string; className?: string }) {
  const issue = useIssue(name);
  const [v, setV] = useState(defaultValue ?? "");
  return (
    <FieldShell label={label} hint={hint ?? "Copy it from the address bar of the page."} name={name} className={className}>
      <Input
        id={name}
        name={name}
        inputMode="url"
        autoComplete="url"
        value={v}
        placeholder={placeholder}
        aria-invalid={!!issue || undefined}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => {
          const t = v.trim();
          if (t && !/^[a-z][a-z0-9+.-]*:/i.test(t)) setV(`https://${t.replace(/^\/+/, "")}`);
        }}
      />
    </FieldShell>
  );
}
