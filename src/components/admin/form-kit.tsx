"use client";

import { useRouter } from "next/navigation";
import { createContext, useActionState, useContext, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImageUp, Link2, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LOCALE_META, LOCALES, type Locale, type Localized } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { uploadPhoto } from "@/lib/upload-client";
import type { ActionResult, SaveState } from "@/server/content-actions";
import { Notice, relTime } from "./kit";

// Building blocks for every content editor in the admin. Inputs are plain
// named form fields, so a whole editor posts as one FormData to a server action.

const IssuesContext = createContext<Record<string, string>>({});

export type WaitingChange = { id: string; by: string; at: string; mine: boolean };

export function ContentForm({
  action,
  id,
  listHref,
  children,
  aside,
  waiting,
}: {
  action: (s: SaveState, f: FormData) => Promise<SaveState>;
  id?: string;
  /** List page, used by Cancel. */
  listHref: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
  /** A change to this item already waiting for approval. */
  waiting?: WaitingChange | null;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <IssuesContext.Provider value={state?.issues ?? {}}>
      {waiting && (
        <Notice tone="warning" className="mb-6">
          {waiting.mine ? "Your change" : `A change by ${waiting.by}`} to this is waiting for approval (asked {relTime(waiting.at)}).{" "}
          {waiting.mine ? "Saving again replaces it with the new version." : "It needs a decision before anyone else can change this."}{" "}
          <a href={`/admin/approvals?box=${waiting.mine ? "mine" : "waiting"}#${waiting.id}`} className="font-semibold underline">
            See the request
          </a>
        </Notice>
      )}
      <form action={formAction} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {id && <input type="hidden" name="id" value={id} />}
        <div className="min-w-0 space-y-6">{children}</div>
        <div className="space-y-6">
          <div className="space-y-4 border bg-card p-4 lg:sticky lg:top-28">
            {aside}
            <div className="space-y-3 border-t pt-4">
              {state?.ok && <Notice tone={state.pending ? "neutral" : "good"}>{state.message ?? "Saved."}</Notice>}
              {state?.error && <Notice tone="critical">{state.error}</Notice>}
              <div className="flex gap-2">
                <Button type="submit" disabled={pending} className="flex-1">
                  {pending && <Loader2 className="animate-spin" />}
                  {pending ? "Sending…" : "Send for approval"}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.push(listHref)}>
                  {state?.ok ? "Back" : "Cancel"}
                </Button>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Changes to the website go live after a second person approves them in Approvals.
              </p>
            </div>
          </div>
        </div>
      </form>
    </IssuesContext.Provider>
  );
}

export function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border bg-card">
      <header className="border-b px-5 py-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </header>
      <div className="space-y-5 p-5">{children}</div>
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
        className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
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
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch checked={on} onCheckedChange={setOn} aria-label={label} />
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
        <div className="flex rounded-md border bg-muted/50 p-0.5" role="tablist">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={tab === l}
              onClick={() => setTab(l)}
              title={LOCALE_META[l].label}
              className={cn(
                "relative rounded px-2 py-0.5 text-[11px] font-semibold uppercase transition-colors",
                tab === l ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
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
      {LOCALES.map((l) => {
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
        return multiline ? <Textarea key={l} rows={rows} {...common} /> : <Input key={l} {...common} />;
      })}
      {issue ? (
        <p className="text-xs text-destructive">{issue}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {tab === "en" ? (hint ?? "English is required; other languages fall back to it.") : `Leave empty to show the English text.`}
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
}: {
  label: string;
  hint?: string;
  name: string;
  value: string[];
  max?: number;
  uploads: boolean;
}) {
  const [urls, setUrls] = useState<string[]>(value);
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
    const u = paste.trim();
    if (!/^https?:\/\//.test(u)) return;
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
            <li key={u} className="group relative overflow-hidden rounded-md border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary URLs */}
              <img src={u.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_480/")} alt="" className={cn("w-full object-cover", max === 1 ? "aspect-[16/9]" : "aspect-[4/3]")} />
              {i === 0 && max > 1 && <span className="absolute start-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">Main</span>}
              <div className="absolute end-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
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
              className={cn("flex flex-col justify-end rounded-md border border-dashed bg-muted/50 p-3", max === 1 ? "aspect-[16/9]" : "aspect-[4/3]")}
            >
              <p className="truncate text-xs text-muted-foreground">{q.name}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-border">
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
            "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed px-4 py-7 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            dragging ? "border-primary bg-primary/5" : "hover:border-foreground/30 hover:bg-muted/40",
          )}
        >
          <input ref={fileRef} type="file" accept="image/*" multiple={max > 1} hidden onChange={(e) => onFiles(e.target.files)} />
          <ImageUp className="size-5 text-muted-foreground" />
          <p className="text-sm">
            <span className="font-medium text-primary">Choose {max > 1 ? "photos" : "a photo"}</span> or drag {max > 1 ? "them" : "it"} here
          </p>
          <p className="text-xs text-muted-foreground">JPG, PNG or WebP · large photos are resized automatically</p>
        </div>
      )}

      {!full && !uploads && (
        <p className="rounded-md border border-dashed bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
          Uploading from this computer needs Cloudinary to be connected (CLOUDINARY_URL). Until then, paste a link to an image.
        </p>
      )}

      {!full &&
        (showLink ? (
          <div className="flex gap-2">
            <Input
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder="https://…"
              aria-label="Image link"
              className="h-8 min-w-0 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
            />
            <Button type="button" variant="outline" size="sm" disabled={!/^https?:\/\//.test(paste.trim())} onClick={addLink}>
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
      className="flex size-7 items-center justify-center rounded bg-black/60 text-white hover:bg-black/80 disabled:opacity-40"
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
          onClick={() => start(async () => setResult(await action()))}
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
