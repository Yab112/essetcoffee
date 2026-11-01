"use client";

import { useRouter } from "next/navigation";
import { createContext, useActionState, useContext, useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Link2, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LOCALE_META, LOCALES, type Locale, type Localized } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { uploadImage, type SaveState } from "@/server/content-actions";

// Building blocks for every content editor in the admin. Inputs are plain
// named form fields, so a whole editor posts as one FormData to a server action.

const IssuesContext = createContext<Record<string, string>>({});

export function ContentForm({
  action,
  id,
  listHref,
  children,
  aside,
}: {
  action: (s: SaveState, f: FormData) => Promise<SaveState>;
  id?: string;
  /** List page; new records open at `${listHref}/${id}` after creation. */
  listHref: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.ok) {
      toast.success("Saved. The website is updated.");
      if (!id && state.id) router.replace(`${listHref}/${state.id}`);
    } else if (state?.error) toast.error(state.error);
  }, [state, id, listHref, router]);

  return (
    <IssuesContext.Provider value={state?.issues ?? {}}>
      <form action={formAction} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {id && <input type="hidden" name="id" value={id} />}
        <div className="min-w-0 space-y-6">{children}</div>
        <div className="space-y-6">
          <div className="space-y-4 rounded-lg border bg-card p-5 lg:sticky lg:top-6">
            {aside}
            <div className="flex gap-2 border-t pt-4">
              <Button type="submit" disabled={pending} className="flex-1">
                {pending && <Loader2 className="animate-spin" />}
                {pending ? "Saving…" : id ? "Save changes" : "Create"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push(listHref)}>
                Cancel
              </Button>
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
  const [busy, startUpload] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const full = urls.length >= max;

  const add = (u: string) => setUrls((prev) => (prev.includes(u) ? prev : [...prev, u].slice(0, max)));
  const move = (i: number, d: -1 | 1) =>
    setUrls((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    startUpload(async () => {
      for (const file of [...files].slice(0, max - urls.length)) {
        const fd = new FormData();
        fd.set("file", file);
        const res = await uploadImage(fd);
        if (res.url) add(res.url);
        else toast.error(res.error ?? "Upload failed");
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  };

  return (
    <div className="space-y-2">
      <p className="text-[13px] font-medium">{label}</p>
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      {urls.length > 0 && (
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
        </ul>
      )}
      {!full && (
        <div className="flex flex-wrap gap-2">
          {uploads && (
            <>
              <input ref={fileRef} type="file" accept="image/*" multiple={max > 1} hidden onChange={(e) => onFiles(e.target.files)} />
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
                {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
                {busy ? "Uploading…" : "Upload"}
              </Button>
            </>
          )}
          <div className="flex min-w-0 flex-1 gap-2">
            <Input
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder="Paste an image URL"
              className="h-8 min-w-0 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (/^https?:\/\//.test(paste.trim())) {
                    add(paste.trim());
                    setPaste("");
                  }
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!/^https?:\/\//.test(paste.trim())}
              onClick={() => {
                add(paste.trim());
                setPaste("");
              }}
            >
              <Link2 /> Add
            </Button>
          </div>
        </div>
      )}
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

/** Delete button with a confirm step, calling a server action then going back to the list. */
export function DeleteButton({ action, listHref, what }: { action: () => Promise<void>; listHref: string; what: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  if (!confirm)
    return (
      <Button type="button" variant="ghost" size="sm" className="w-full justify-start text-destructive hover:text-destructive" onClick={() => setConfirm(true)}>
        <Trash2 /> Delete {what}
      </Button>
    );
  return (
    <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
      <p className="text-xs">Delete this {what}? This can’t be undone.</p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await action();
              toast.success(`Deleted ${what}`);
              router.push(listHref);
            })
          }
        >
          {pending && <Loader2 className="animate-spin" />} Delete
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setConfirm(false)}>
          Keep
        </Button>
      </div>
    </div>
  );
}
