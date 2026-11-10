import { permissionDef } from "@eset/shared/access/permissions";
import { MEDIA_SLOTS } from "@/lib/content/media";
import { LOCALES } from "@eset/shared/i18n/config";

// The "Now / After approval" view of an approval request: exactly what will
// change on the website or in someone's access if it is approved.

type Rec = Record<string, unknown>;

const LABELS: Record<string, string> = {
  lotCode: "Lot code",
  originId: "Region",
  altitudeMin: "Altitude from",
  altitudeMax: "Altitude to",
  cupScore: "Cup score",
  cropYear: "Crop year",
  bagSize: "Packing",
  bagsAvailable: "Bags available",
  sortOrder: "Sort order",
  harvestMonths: "Harvest months",
  keyAreas: "Main districts",
  bestFor: "Best for",
  ourWork: "What we do here",
  eventDate: "Date",
  lat: "Latitude",
  lng: "Longitude",
};
const label = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

const isLocalized = (v: unknown): v is Record<string, string> =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).every((k) => (LOCALES as readonly string[]).includes(k));
const isImage = (v: unknown) => typeof v === "string" && /^https?:\/\/.+\.(jpe?g|png|webp|avif|gif)(\?|$)|res\.cloudinary\.com/.test(v);

function Value({ v }: { v: unknown }) {
  if (v == null || v === "" || (Array.isArray(v) && !v.length) || (isLocalized(v) && !Object.values(v).some(Boolean)))
    return <span className="text-muted-foreground">—</span>;
  if (typeof v === "boolean") return <>{v ? "Yes" : "No"}</>;
  if (isImage(v)) return <Thumb src={v as string} />;
  if (Array.isArray(v)) {
    if (v.every(isImage)) return <span className="flex flex-wrap gap-1">{v.map((s) => <Thumb key={s} src={s} />)}</span>;
    return <>{v.join(", ")}</>;
  }
  if (isLocalized(v))
    return (
      <span className="space-y-0.5">
        {LOCALES.filter((l) => v[l]).map((l) => (
          <span key={l} className="block">
            {l !== "en" && <span className="me-1 font-mono text-[10px] text-muted-foreground uppercase">{l}</span>}
            <span className="line-clamp-3 whitespace-pre-line">{v[l]}</span>
          </span>
        ))}
      </span>
    );
  if (typeof v === "object")
    return <pre className="max-h-40 overflow-auto font-mono text-[11px] whitespace-pre-wrap">{JSON.stringify(v, null, 2)}</pre>;
  return <span className="whitespace-pre-line">{String(v)}</span>;
}

function Thumb({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small preview of an arbitrary image URL
  return <img src={src.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_fill,w_96,h_72/")} alt="" className="h-12 w-16 border object-cover" />;
}

function DiffTable({ rows }: { rows: { key: string; now: unknown; after: unknown }[] }) {
  if (!rows.length) return <p className="text-xs text-muted-foreground">No visible changes.</p>;
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th className="w-40">Field</th>
          <th>Now</th>
          <th>After approval</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <td className="text-muted-foreground">{/[ ›·]/.test(r.key) ? r.key : label(r.key)}</td>
            <td className="text-muted-foreground">
              <Value v={r.now} />
            </td>
            <td className="bg-emerald-600/5 font-medium">
              <Value v={r.after} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const SKIP = new Set(["id", "createdAt", "updatedAt", "origin", "coffees"]);
// Same rule as the server: empty translations and key order are not changes.
function norm(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(norm);
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== "" && x != null).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, norm(x)]));
  return v === "" ? null : (v ?? null);
}
const same = (a: unknown, b: unknown) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

function PermList({ keys, tone }: { keys: string[]; tone: "add" | "remove" }) {
  return (
    <ul className="space-y-0.5">
      {keys.map((k) => (
        <li key={k} className={tone === "add" ? "text-emerald-800 dark:text-emerald-300" : "text-destructive"}>
          {tone === "add" ? "+ " : "− "}
          {permissionDef(k)?.label ?? k} <span className="font-mono text-[10px] text-muted-foreground">{k}</span>
        </li>
      ))}
    </ul>
  );
}

export function ApprovalChange({ action, payload, before }: { action: string; payload: Rec; before: Rec | null }) {
  if (action === "content.save") {
    const data = (payload.data ?? {}) as Rec;
    const rows = Object.keys(data)
      .filter((k) => !SKIP.has(k) && (!before || !same(before[k], data[k])) && (before || (data[k] != null && data[k] !== "" && !(Array.isArray(data[k]) && !(data[k] as unknown[]).length))))
      .map((k) => ({ key: k, now: before?.[k], after: data[k] }));
    return <DiffTable rows={rows} />;
  }
  if (action === "content.patch") {
    const patch = (payload.patch ?? {}) as Rec;
    return <DiffTable rows={Object.keys(patch).map((k) => ({ key: k, now: before?.[k], after: patch[k] }))} />;
  }
  if (action === "content.delete" && before) {
    const keys = ["name", "title", "lotCode", "slug", "published"].filter((k) => k in before);
    return (
      <div className="space-y-2">
        <p className="text-xs font-medium text-destructive">This will be deleted:</p>
        <DiffTable rows={keys.map((k) => ({ key: k, now: before[k], after: null }))} />
      </div>
    );
  }
  if (action === "settings.save") {
    const values = (payload.values ?? {}) as Rec;
    const rows: { key: string; now: unknown; after: unknown }[] = [];
    for (const [group, v] of Object.entries(values)) {
      const b = (before?.[group] ?? {}) as Rec;
      for (const [k, x] of Object.entries(v as Rec)) if (!same(b[k], x)) rows.push({ key: `${group} · ${label(k)}`, now: b[k], after: x });
    }
    return <DiffTable rows={rows} />;
  }
  if (action === "site.save") {
    const after = (payload.value ?? {}) as Rec;
    const now = ((before?.value as Rec) ?? {}) as Rec;
    const key = String(payload.key);
    const keys = [...new Set([...Object.keys(now), ...Object.keys(after)])].filter((k) => !same(now[k], after[k]));
    const name = (k: string) =>
      key === "media" ? (MEDIA_SLOTS.find((m) => m.key === k)?.label ?? k) + ` · ${MEDIA_SLOTS.find((m) => m.key === k)?.page ?? ""}` : k.split(".").map(label).join(" › ");
    return (
      <DiffTable
        rows={keys.map((k) => ({
          key: name(k),
          now: key === "media" ? (now[k] ?? MEDIA_SLOTS.find((m) => m.key === k)?.fallback) : now[k],
          after: key === "media" ? (after[k] ?? MEDIA_SLOTS.find((m) => m.key === k)?.fallback) : after[k],
        }))}
      />
    );
  }
  if (action === "staff.set_roles") {
    const b = (before ?? {}) as { roles?: string[]; permissions?: string[] };
    return (
      <dl className="grid gap-x-6 gap-y-2 text-xs sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted-foreground">Roles now</dt>
        <dd>{b.roles?.join(", ") || "None"}</dd>
        <dt className="text-muted-foreground">Roles after</dt>
        <dd className="font-medium">{(payload.roleNames as string[] | undefined)?.join(", ") ?? `${(payload.roleIds as string[]).length} role(s)`}</dd>
      </dl>
    );
  }
  if (action === "role.update") {
    const b = (before ?? {}) as { permissions?: string[] };
    const after = (payload.permissions as string[]) ?? [];
    const added = after.filter((p) => !b.permissions?.includes(p));
    const removed = (b.permissions ?? []).filter((p) => !after.includes(p));
    return (
      <div className="grid gap-4 text-xs sm:grid-cols-2">
        <div>
          <p className="mb-1 font-medium">Adds</p>
          {added.length ? <PermList keys={added} tone="add" /> : <p className="text-muted-foreground">Nothing</p>}
        </div>
        <div>
          <p className="mb-1 font-medium">Removes</p>
          {removed.length ? <PermList keys={removed} tone="remove" /> : <p className="text-muted-foreground">Nothing</p>}
        </div>
      </div>
    );
  }
  if (action === "email.send")
    return (
      <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted-foreground">Subject</dt>
        <dd className="font-medium">{String(payload.subject ?? "")}</dd>
        <dt className="text-muted-foreground">Recipients</dt>
        <dd>{String(payload.recipients ?? "?")} subscribers (counted when asked)</dd>
        <dt className="text-muted-foreground">When</dt>
        <dd>{payload.scheduledAt ? new Date(String(payload.scheduledAt)).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC" : "Right after approval"}</dd>
        <dt className="text-muted-foreground">Email</dt>
        <dd>
          <a href={`/admin/email/campaigns/${String(payload.campaignId)}`} className="font-semibold text-primary underline">
            Open the campaign and its preview
          </a>
        </dd>
      </dl>
    );
  if (action === "staff.invite")
    return (
      <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted-foreground">Name</dt>
        <dd>{String(payload.name)}</dd>
        <dt className="text-muted-foreground">Email</dt>
        <dd>{String(payload.email)}</dd>
        <dt className="text-muted-foreground">Roles</dt>
        <dd className="font-medium">{(payload.roleNames as string[] | undefined)?.join(", ") || "None"}</dd>
      </dl>
    );
  return null;
}
