"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FileSpreadsheet, Loader2, Plus, Search, UserPlus } from "lucide-react";
import { Notice } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LOCALE_META, LOCALES } from "@eset/shared/i18n/config";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { parseCsv } from "@eset/shared/email/csv";
import { readXlsx } from "@/lib/xlsx-read";
import {
  addSubscriber,
  createEmailGroup,
  deleteSubscriber,
  importSubscriberRows,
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

export type GroupOption = { key: string; label: string; count: number };

export function SubscriberFilters({ groups }: { groups: GroupOption[] }) {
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
        <select value={params.get("tag") ?? ""} onChange={(e) => push({ tag: e.target.value || null })} className="native-select w-auto" aria-label="Group">
          <option value="">Any group</option>
          {groups.map((g) => (
            <option key={g.key} value={g.key}>
              {g.label}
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

// ---------- Groups ----------

/** Tick boxes for groups, with "New group" right there. */
function GroupPicker({ groups, value, onChange, onCreated }: { groups: GroupOption[]; value: string[]; onChange: (v: string[]) => void; onCreated: (g: GroupOption) => void }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-1.5">
      {groups.length === 0 && !adding && <p className="text-xs text-muted-foreground">No groups yet.</p>}
      <div className="grid gap-1 sm:grid-cols-2">
        {groups.map((g) => (
          <label key={g.key} className="flex cursor-pointer items-center gap-2 text-[13px]">
            <input type="checkbox" className="size-3.5 accent-[#124234]" checked={value.includes(g.key)} onChange={() => onChange(value.includes(g.key) ? value.filter((x) => x !== g.key) : [...value, g.key])} />
            {g.label} <span className="text-muted-foreground tabular-nums">({g.count})</span>
          </label>
        ))}
      </div>
      {adding ? (
        <div className="flex gap-1.5">
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example: Buyers in Korea"
            maxLength={60}
            className="h-8 text-sm"
            aria-label="Name of the new group"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                (e.currentTarget.nextElementSibling as HTMLButtonElement | null)?.click();
              }
            }}
          />
          <Button
            type="button"
            size="sm"
            disabled={!name.trim() || pending}
            onClick={() =>
              start(async () => {
                setErr(null);
                const r = await createEmailGroup(name);
                if (!r.ok) return setErr(r.error);
                const g = { key: r.id!, label: name.trim(), count: groups.find((x) => x.key === r.id)?.count ?? 0 };
                onCreated(g);
                onChange([...new Set([...value, g.key])]);
                setName("");
                setAdding(false);
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />}
            Create
          </Button>
        </div>
      ) : (
        <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}>
          <Plus /> New group
        </Button>
      )}
      {err && <p className="text-xs text-destructive">{err}</p>}
    </div>
  );
}

function useGroups(initial: GroupOption[]) {
  const [groups, setGroups] = useState(initial);
  return { groups, add: (g: GroupOption) => setGroups((l) => (l.some((x) => x.key === g.key) ? l : [...l, g])) };
}

// ---------- Add people ----------

export function AddPeople({ groups: initial }: { groups: GroupOption[] }) {
  const [open, setOpen] = useState(false);
  const { busy, result, act } = useAction();
  const { groups, add } = useGroups(initial);
  const [picked, setPicked] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <UserPlus /> Add people
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add a person</DialogTitle>
            <DialogDescription>For a buyer who asked you in person, by phone or by email.</DialogDescription>
          </DialogHeader>
          <form
            ref={form}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const s = (k: string) => String(f.get(k) ?? "");
              act(
                "add",
                () => addSubscriber({ email: s("email"), name: s("name"), company: s("company"), country: s("country"), locale: s("locale") as "en", tags: picked, consent }),
                undefined,
                () => {
                  form.current?.reset();
                  setPicked([]);
                  setConsent(false);
                },
              );
            }}
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <Input name="email" type="email" required placeholder="Email address" aria-label="Email address" className="sm:col-span-2" />
              <Input name="name" placeholder="Name" aria-label="Name" />
              <Input name="company" placeholder="Company" aria-label="Company" />
              <Input name="country" placeholder="Country" aria-label="Country" />
              <select name="locale" className="native-select" aria-label="Language for our emails" defaultValue="en">
                {LOCALES.map((l) => (
                  <option key={l} value={l}>
                    Emails in {LOCALE_META[l].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium">Groups</p>
              <GroupPicker groups={groups} value={picked} onChange={setPicked} onCreated={add} />
            </div>
            <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
              <span>They told me they want our emails. (If not ticked, we first send them an email asking them to confirm.)</span>
            </label>
            <Button type="submit" size="sm" disabled={!!busy}>
              {busy && <Loader2 className="animate-spin" />}
              Add
            </Button>
            <Result r={result} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- Import from Excel / CSV ----------

const FIELDS = [
  { key: "email", label: "Email address" },
  { key: "name", label: "Name" },
  { key: "company", label: "Company" },
  { key: "country", label: "Country" },
  { key: "language", label: "Language" },
] as const;
type FieldKey = (typeof FIELDS)[number]["key"] | "";

/** Guess what a column holds from its heading, or from the cells when the heading says nothing. */
function guess(header: string, sample: string[]): FieldKey {
  const h = header.toLowerCase().replace(/[^a-z\u0600-\u06ff\u4e00-\u9fff]/g, "");
  if (/mail|邮箱|بريد/.test(h)) return "email";
  if (/company|organi[sz]ation|firm|business|roaster|公司|شركة/.test(h)) return "company";
  if (/country|nation|国家|بلد|دولة/.test(h)) return "country";
  if (/lang|locale|语言|لغة/.test(h)) return "language";
  if (/name|contact|person|姓名|اسم/.test(h)) return "name";
  if (sample.filter(Boolean).length && sample.filter(Boolean).every((v) => /@.+\./.test(v))) return "email";
  return "";
}

export function ImportPeople({ groups: initial }: { groups: GroupOption[] }) {
  const [open, setOpen] = useState(false);
  const { busy, result, act } = useAction();
  const { groups, add } = useGroups(initial);
  const [file, setFile] = useState<{ name: string; rows: string[][] } | null>(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [map, setMap] = useState<FieldKey[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const reset = () => {
    setFile(null);
    setMap([]);
    setPicked([]);
    setConsent(false);
    setError(null);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (f.size > 5 * 1024 * 1024) return setError("The file is larger than 5 MB. Split it into smaller files.");
    setReading(true);
    try {
      const rows = /\.xlsx$/i.test(f.name) ? await readXlsx(await f.arrayBuffer(), 10_001) : parseCsv(await f.text(), 10_001);
      if (/\.xls$/i.test(f.name)) throw new Error("This is an old Excel file (.xls). In Excel choose “Save as” and pick “Excel Workbook (.xlsx)” or “CSV”.");
      if (!rows.length) throw new Error("The file is empty.");
      const width = Math.max(...rows.slice(0, 50).map((r) => r.length));
      const first = rows[0];
      const header = !first.some((c) => /@.+\./.test(c));
      setHasHeader(header);
      const guessed = Array.from({ length: width }, (_, i) => guess(header ? (first[i] ?? "") : "", rows.slice(header ? 1 : 0, 20).map((r) => r[i] ?? "")));
      // Each field only once.
      const seen = new Set<string>();
      setMap(guessed.map((g) => (g && !seen.has(g) ? (seen.add(g), g) : "")));
      setFile({ name: f.name, rows });
    } catch (err) {
      setError(err instanceof Error ? err.message : "This file couldn’t be read.");
    } finally {
      setReading(false);
    }
  };

  const body = file ? (hasHeader ? file.rows.slice(1) : file.rows) : [];
  const emailCol = map.indexOf("email");
  const valid = emailCol >= 0 ? body.filter((r) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((r[emailCol] ?? "").trim())).length : 0;
  const width = map.length;

  const submit = () => {
    if (!file) return;
    const rows = body.slice(0, 10_000).map((r) => {
      const out: Record<string, string> = {};
      map.forEach((k, i) => {
        if (k) out[k] = (r[i] ?? "").slice(0, 400);
      });
      return out as { email: string; name?: string; company?: string; country?: string; language?: string };
    });
    act("import", () => importSubscriberRows({ rows, groups: picked, consent: consent as true, fileName: file.name }), undefined, reset);
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        <FileSpreadsheet /> Import from Excel or CSV
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Import people from a spreadsheet</DialogTitle>
            <DialogDescription>From Excel, Google Sheets (download as .xlsx or .csv), a trade-fair scanner or another email tool.</DialogDescription>
          </DialogHeader>

          {!file ? (
            <div className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-dashed px-4 py-10 text-center hover:bg-muted/40">
                <FileSpreadsheet className="size-6 text-muted-foreground" />
                <span className="text-sm">
                  {reading ? "Reading…" : <><span className="font-medium text-primary underline underline-offset-2">Choose a file</span> (.xlsx or .csv)</>}
                </span>
                <span className="text-xs text-muted-foreground">Up to 10,000 people. One person per row.</span>
                <input type="file" accept=".xlsx,.csv,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              {error && <Notice tone="critical">{error}</Notice>}
              <Result r={result} />
            </div>
          ) : (
            <div className="space-y-5">
              <section>
                <p className="text-sm font-semibold">1. Tell us what is in each column</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  We guessed from the headings. Change any that are wrong; choose “Leave out” for columns you don’t need. The first rows of <strong>{file.name}</strong> are shown.
                </p>
                <label className="mt-2 flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} />
                  The first row holds column headings, not a person
                </label>
                <div className="mt-2 overflow-x-auto border">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/40">
                        {Array.from({ length: width }, (_, i) => (
                          <th key={i} className="min-w-36 p-1.5 text-start font-normal">
                            <select
                              className="native-select w-full"
                              aria-label={`Column ${i + 1}`}
                              value={map[i]}
                              onChange={(e) => {
                                const v = e.target.value as FieldKey;
                                setMap((m) => m.map((x, j) => (j === i ? v : v && x === v ? "" : x)));
                              }}
                            >
                              <option value="">Leave out</option>
                              {FIELDS.map((f) => (
                                <option key={f.key} value={f.key}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                            {hasHeader && <span className="mt-1 block truncate px-0.5 text-[11px] text-muted-foreground">Heading: {file.rows[0][i] || "(none)"}</span>}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {body.slice(0, 5).map((r, ri) => (
                        <tr key={ri} className="border-b last:border-0">
                          {Array.from({ length: width }, (_, i) => (
                            <td key={i} className={cn("max-w-48 truncate px-2 py-1.5", !map[i] && "text-muted-foreground/60")}>
                              {r[i] || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className={cn("mt-2 text-xs", emailCol < 0 ? "text-destructive" : "text-muted-foreground")}>
                  {emailCol < 0
                    ? "Choose which column holds the email address."
                    : `${valid} of ${body.length} rows have a valid email address${valid < body.length ? "; the others are skipped" : ""}.`}
                </p>
              </section>

              <section>
                <p className="text-sm font-semibold">2. Put everyone in these groups (optional)</p>
                <div className="mt-2">
                  <GroupPicker groups={groups} value={picked} onChange={setPicked} onCreated={add} />
                </div>
              </section>

              <section className="space-y-3">
                <p className="text-sm font-semibold">3. Import</p>
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                  <span>Everyone in this file agreed to receive our emails (for example, buyers who asked to be kept informed). The law and Gmail require this.</span>
                </label>
                <div className="flex gap-2">
                  <Button type="button" size="sm" disabled={!!busy || emailCol < 0 || !valid || !consent} onClick={submit}>
                    {busy && <Loader2 className="animate-spin" />}
                    Import {valid} {valid === 1 ? "person" : "people"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={reset}>
                    Choose another file
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">People already on the list keep their details; anyone who unsubscribed stays unsubscribed.</p>
                <Result r={result} />
              </section>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- One row ----------

export function SubscriberRowActions({
  s,
  groups: initial,
}: {
  s: { id: string; email: string; status: string; name: string | null; company: string | null; country: string | null; locale: string; tags: string[] };
  groups: GroupOption[];
}) {
  const { busy, result, act } = useAction();
  const [editing, setEditing] = useState(false);
  const { groups, add } = useGroups(initial);
  const [picked, setPicked] = useState(s.tags);
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap justify-end gap-1">
        <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)}>
          Groups
        </Button>
        {s.status === "pending" && (
          <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => act("resend", () => resendConfirmation(s.id))}>
            Ask again to confirm
          </Button>
        )}
        {(s.status === "active" || s.status === "pending") && (
          <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => act("unsub", () => unsubscribeSubscriber(s.id), `Stop sending emails to ${s.email}?`)}>
            Unsubscribe
          </Button>
        )}
        <Button size="sm" variant="ghost" className="text-destructive" disabled={!!busy} onClick={() => act("delete", () => deleteSubscriber(s.id), `Delete ${s.email} and their history for good?`)}>
          Delete
        </Button>
        {busy && <Loader2 className="size-4 animate-spin self-center" />}
      </div>
      {editing && (
        <div className="w-80 space-y-2 border bg-card p-3 text-start">
          <GroupPicker groups={groups} value={picked} onChange={setPicked} onCreated={add} />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => act("tags", () => updateSubscriber(s.id, { name: s.name ?? "", company: s.company ?? "", country: s.country ?? "", locale: s.locale, tags: picked }), undefined, () => setEditing(false))}
            >
              Save groups
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      <Result r={result} />
    </div>
  );
}
