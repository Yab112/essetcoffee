"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search } from "lucide-react";
import { Notice } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LOCALE_META, LOCALES } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import {
  addSubscriber,
  deleteSubscriber,
  importSubscribers,
  resendConfirmation,
  unsubscribeSubscriber,
  updateSubscriber,
  type EmailResult,
} from "@/server/email-actions";
import { SUBSCRIBER_STATUS } from "./email-bits";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<EmailResult | null>(null);
  const [, start] = useTransition();
  const act = (key: string, fn: () => Promise<EmailResult>, confirmText?: string, onOk?: () => void) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(key);
    setResult(null);
    start(async () => {
      try {
        const r = await fn();
        setResult(r);
        if (r.ok) {
          onOk?.();
          router.refresh();
        }
      } catch {
        setResult({ ok: false, error: "Something went wrong. Please try again." });
      } finally {
        setBusy(null);
      }
    });
  };
  return { busy, result, act };
}

const Result = ({ r }: { r: EmailResult | null }) => (r ? <Notice tone={r.ok ? "good" : "critical"}>{r.ok ? r.message : r.error}</Notice> : null);

// ---------- Filters ----------

export function SubscriberFilters({ tags }: { tags: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const push = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    const qs = next.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const t = setTimeout(() => push({ q: q.trim() || null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const status = params.get("status") ?? "";
  return (
    <div className="space-y-3">
      <div className="flex gap-0 overflow-x-auto border-b">
        {[["", "All"], ...Object.entries(SUBSCRIBER_STATUS).map(([k, v]) => [k, v.label])].map(([value, label]) => (
          <button
            key={value || "all"}
            type="button"
            onClick={() => push({ status: value || null })}
            className={cn("relative shrink-0 px-3 py-2 text-[13px] whitespace-nowrap", status === value ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {label}
            {status === value && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email, name, company…" className="ps-8" aria-label="Search subscribers" />
        </div>
        <select value={params.get("tag") ?? ""} onChange={(e) => push({ tag: e.target.value || null })} className="native-select w-auto" aria-label="Tag">
          <option value="">Any tag</option>
          {tags.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select value={params.get("locale") ?? ""} onChange={(e) => push({ locale: e.target.value || null })} className="native-select w-auto" aria-label="Language">
          <option value="">Any language</option>
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {LOCALE_META[l].label}
            </option>
          ))}
        </select>
        {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>
    </div>
  );
}

// ---------- Add / import ----------

export function AddSubscriber() {
  const { busy, result, act } = useAction();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "");
        act(
          "add",
          () =>
            addSubscriber({
              email: s("email"),
              name: s("name"),
              company: s("company"),
              country: s("country"),
              locale: s("locale") as "en",
              tags: s("tags").split(","),
              consent: f.get("consent") === "on",
            }),
          undefined,
          () => form.current?.reset(),
        );
      }}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Input name="email" type="email" required placeholder="Email" aria-label="Email" />
        <Input name="name" placeholder="Name" aria-label="Name" />
        <Input name="company" placeholder="Company" aria-label="Company" />
        <Input name="country" placeholder="Country" aria-label="Country" />
        <select name="locale" className="native-select" aria-label="Language" defaultValue="en">
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {LOCALE_META[l].label}
            </option>
          ))}
        </select>
        <Input name="tags" placeholder="Tags, comma separated" aria-label="Tags" />
      </div>
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" name="consent" className="mt-0.5" />
        <span>They told me they want these emails (otherwise they get a confirmation email first).</span>
      </label>
      <Button type="submit" size="sm" disabled={!!busy}>
        {busy && <Loader2 className="animate-spin" />}
        Add subscriber
      </Button>
      <Result r={result} />
    </form>
  );
}

export function ImportSubscribers() {
  const { busy, result, act } = useAction();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        act("import", () => importSubscribers(f), undefined, () => form.current?.reset());
      }}
    >
      <p className="text-xs text-muted-foreground">
        A CSV with a header row: <code>email</code> (required), <code>name</code>, <code>company</code>, <code>country</code>, <code>language</code>, <code>tags</code> (separated by |). Up
        to 10,000 rows, 2 MB. People who unsubscribed stay unsubscribed.
      </p>
      <Input name="file" type="file" accept=".csv,text/csv" required aria-label="CSV file" />
      <Input name="tags" placeholder="Add these tags to everyone in the file (optional)" aria-label="Tags for everyone" />
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span>Everyone in this file agreed to receive our emails (for example, buyers who asked to be kept informed). Required by anti-spam law and by our email provider.</span>
      </label>
      <Button type="submit" size="sm" disabled={!!busy}>
        {busy && <Loader2 className="animate-spin" />}
        Import
      </Button>
      <Result r={result} />
    </form>
  );
}

// ---------- One row ----------

export function SubscriberRowActions({ s }: { s: { id: string; email: string; status: string; name: string | null; company: string | null; country: string | null; locale: string; tags: string[] } }) {
  const { busy, result, act } = useAction();
  const [editing, setEditing] = useState(false);
  const [tags, setTags] = useState(s.tags.join(", "));
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap justify-end gap-1">
        <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)}>
          Tags
        </Button>
        {s.status === "pending" && (
          <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => act("resend", () => resendConfirmation(s.id))}>
            Resend confirmation
          </Button>
        )}
        {(s.status === "active" || s.status === "pending") && (
          <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => act("unsub", () => unsubscribeSubscriber(s.id), `Unsubscribe ${s.email}?`)}>
            Unsubscribe
          </Button>
        )}
        <Button size="sm" variant="ghost" className="text-destructive" disabled={!!busy} onClick={() => act("delete", () => deleteSubscriber(s.id), `Delete ${s.email} and their history for good?`)}>
          Delete
        </Button>
        {busy && <Loader2 className="size-4 animate-spin self-center" />}
      </div>
      {editing && (
        <form
          className="flex gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            act("tags", () => updateSubscriber(s.id, { name: s.name ?? "", company: s.company ?? "", country: s.country ?? "", locale: s.locale, tags: tags.split(",") }), undefined, () => setEditing(false));
          }}
        >
          <Input value={tags} onChange={(e) => setTags(e.target.value)} className="h-8 w-56" aria-label="Tags" />
          <Button size="sm" type="submit">
            Save
          </Button>
        </form>
      )}
      <Result r={result} />
    </div>
  );
}
