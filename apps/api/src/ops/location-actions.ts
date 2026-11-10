import { randomInt } from "node:crypto";
import { z } from "zod";
import { invalidate } from "@api/core/cache";
import { refresh } from "@api/core/context";
import { audit, requireStaff } from "@api/lib/access/staff";
import { LOCATIONS_TAG } from "@api/lib/data/locations";
import { areaRepo, branchRepo, feedbackRepo, tableRepo } from "@api/lib/db";
import { TABLE_CODE_ALPHABET, TABLE_CODE_LENGTH } from "@eset/shared/locations";

// Feedback locations (Admin → Guest feedback → Locations): branches, the
// rooms/areas inside them, and the tables in each room. Each table gets a
// random code for its QR link. Every change is in the audit log.
//
// Deleting never touches responses: they keep the names they were given, and
// their branch/room/table ids become empty (ON DELETE SET NULL).

export type LocationKind = "branch" | "area" | "table";
export type LocationActionState = { ok?: boolean; error?: string; added?: number } | undefined;

const uuid = z.uuid();
const kind = z.enum(["branch", "area", "table"]);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .transform((v) => v || null);

const form = (f: FormData, k: string) => (f.get(k) as string | null) ?? "";
const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "Check the form";

function done() {
  // The guest form caches what a code points to.
  invalidate(LOCATIONS_TAG);
  refresh();
}

/** 8 random characters, e.g. "k7m2x9qp". */
function newTableCode() {
  let s = "";
  for (let i = 0; i < TABLE_CODE_LENGTH; i++) s += TABLE_CODE_ALPHABET[randomInt(TABLE_CODE_ALPHABET.length)];
  return s;
}

const isUniqueViolation = (err: unknown) => {
  const e = err as { code?: string; driverError?: { code?: string } } | null;
  return e?.code === "23505" || e?.driverError?.code === "23505";
};

async function nextOrder(repo: { find: (o: object) => Promise<{ sortOrder: number }[]> }, where: object = {}) {
  const last = await repo.find({ where, order: { sortOrder: "DESC" }, take: 1 });
  return (last[0]?.sortOrder ?? 0) + 10;
}

// ---------- Branches

const branchSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "At most 80 characters"),
  nameAm: optional(80),
  active: z.boolean(),
});

export async function saveBranch(_: LocationActionState, f: FormData): Promise<LocationActionState> {
  const staff = await requireStaff("feedback.manage");
  const parsed = branchSchema.safeParse({ name: form(f, "name"), nameAm: form(f, "nameAm"), active: f.get("active") !== "false" });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const repo = await branchRepo();
  const id = form(f, "id");
  if (id) {
    const row = await repo.findOneBy({ id: uuid.parse(id) });
    if (!row) return { error: "This branch was deleted." };
    await repo.update({ id: row.id }, parsed.data);
  } else await repo.insert({ ...parsed.data, sortOrder: await nextOrder(repo) });
  await audit(staff, "location.branch_saved", parsed.data.name, { new: !id, active: parsed.data.active });
  done();
  return { ok: true };
}

// ---------- Rooms / areas

const areaSchema = z.object({
  branchId: uuid,
  name: z.string().trim().min(1, "Name is required").max(80, "At most 80 characters"),
  nameAm: optional(80),
  active: z.boolean(),
});

export async function saveArea(_: LocationActionState, f: FormData): Promise<LocationActionState> {
  const staff = await requireStaff("feedback.manage");
  const parsed = areaSchema.safeParse({ branchId: form(f, "branchId"), name: form(f, "name"), nameAm: form(f, "nameAm"), active: f.get("active") !== "false" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "branchId" ? "Pick a branch" : firstIssue(parsed.error) };
  const branch = await (await branchRepo()).findOneBy({ id: parsed.data.branchId });
  if (!branch) return { error: "That branch was deleted." };
  const repo = await areaRepo();
  const id = form(f, "id");
  if (id) {
    const row = await repo.findOneBy({ id: uuid.parse(id) });
    if (!row) return { error: "This room was deleted." };
    const moved = row.branchId !== branch.id;
    await repo.update({ id: row.id }, { ...parsed.data, ...(moved ? { sortOrder: await nextOrder(repo, { branchId: branch.id }) } : {}) });
  } else await repo.insert({ ...parsed.data, sortOrder: await nextOrder(repo, { branchId: branch.id }) });
  await audit(staff, "location.area_saved", `${parsed.data.name} (${branch.name})`, { new: !id, active: parsed.data.active });
  done();
  return { ok: true };
}

// ---------- Tables

const tableSchema = z.object({
  areaId: uuid,
  label: z.string().trim().min(1, "Label is required").max(40, "At most 40 characters"),
  labelAm: optional(40),
  active: z.boolean(),
});

/** "1-12" or "1–12": a run of numbered tables (new tables only). */
const RANGE = /^(\d{1,4})\s*[-–]\s*(\d{1,4})$/;
const MAX_AT_ONCE = 100;

export async function saveTable(_: LocationActionState, f: FormData): Promise<LocationActionState> {
  const staff = await requireStaff("feedback.manage");
  const parsed = tableSchema.safeParse({ areaId: form(f, "areaId"), label: form(f, "label"), labelAm: form(f, "labelAm"), active: f.get("active") !== "false" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "areaId" ? "Pick a room" : firstIssue(parsed.error) };
  const area = await (await areaRepo()).findOne({ where: { id: parsed.data.areaId }, relations: { branch: true } });
  if (!area) return { error: "That room was deleted." };
  const where = `${area.name} (${area.branch?.name ?? "?"})`;
  const repo = await tableRepo();
  const id = form(f, "id");

  if (id) {
    const row = await repo.findOneBy({ id: uuid.parse(id) });
    if (!row) return { error: "This table was deleted." };
    const moved = row.areaId !== area.id;
    await repo.update({ id: row.id }, { ...parsed.data, ...(moved ? { sortOrder: await nextOrder(repo, { areaId: area.id }) } : {}) });
    await audit(staff, "location.table_saved", `${parsed.data.label} · ${where}`, { new: false, active: parsed.data.active });
    done();
    return { ok: true };
  }

  const range = parsed.data.label.match(RANGE);
  let labels = [parsed.data.label];
  if (range) {
    const [a, b] = [Number(range[1]), Number(range[2])];
    if (b < a) return { error: "Write the range low to high, like 1–12." };
    if (b - a + 1 > MAX_AT_ONCE) return { error: `At most ${MAX_AT_ONCE} tables at once.` };
    labels = Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
  }
  let order = await nextOrder(repo, { areaId: area.id });
  for (const label of labels) {
    // A clash between two random codes is very unlikely; try again if it happens.
    for (let attempt = 1; ; attempt++) {
      try {
        await repo.insert({ ...parsed.data, label, labelAm: labels.length > 1 ? null : parsed.data.labelAm, code: newTableCode(), sortOrder: order });
        break;
      } catch (err) {
        if (!isUniqueViolation(err) || attempt >= 5) throw err;
      }
    }
    order += 10;
  }
  await audit(staff, labels.length > 1 ? "location.tables_added" : "location.table_saved", labels.length > 1 ? `${labels[0]}–${labels.at(-1)} · ${where}` : `${labels[0]} · ${where}`, {
    new: true,
    count: labels.length,
  });
  done();
  return { ok: true, added: labels.length };
}

// ---------- Shared: switch on/off, reorder, delete

const repoFor = async (k: LocationKind) => (k === "branch" ? branchRepo() : k === "area" ? areaRepo() : tableRepo());
type Row = { id: string; sortOrder: number; active: boolean } & ({ name: string } | { label: string });
const nameOf = (r: Row) => ("name" in r ? r.name : r.label);

/** For the audit log: "Garden (Bole)", "12 · Garden (Bole)". */
async function describe(k: LocationKind, r: Row): Promise<string> {
  if (k === "branch") return nameOf(r);
  if (k === "area") {
    const a = await (await areaRepo()).findOne({ where: { id: r.id }, relations: { branch: true } });
    return `${nameOf(r)} (${a?.branch?.name ?? "?"})`;
  }
  const t = await (await tableRepo()).findOne({ where: { id: r.id }, relations: { area: { branch: true } } });
  return `${nameOf(r)} · ${t?.area?.name ?? "?"} (${t?.area?.branch?.name ?? "?"})`;
}

async function findRow(k: LocationKind, id: string): Promise<Row | null> {
  const repo = (await repoFor(k)) as unknown as { findOneBy: (w: object) => Promise<Row | null> };
  return repo.findOneBy({ id: uuid.parse(id) });
}

/** Off: the QR codes still open the form, but responses aren't tagged with this place. */
export async function setLocationActive(k: LocationKind, id: string, on: boolean) {
  const staff = await requireStaff("feedback.manage");
  const what = kind.parse(k);
  const row = await findRow(what, id);
  if (!row) return { ok: false };
  const repo = (await repoFor(what)) as unknown as { update: (w: object, v: object) => Promise<unknown> };
  await repo.update({ id: row.id }, { active: z.boolean().parse(on) });
  await audit(staff, on ? `location.${what}_activated` : `location.${what}_deactivated`, await describe(what, row));
  done();
  return { ok: true };
}

/** Move one place up or down among its siblings. */
export async function moveLocation(k: LocationKind, id: string, dir: -1 | 1) {
  const staff = await requireStaff("feedback.manage");
  const what = kind.parse(k);
  const key = uuid.parse(id);
  const step = z.union([z.literal(-1), z.literal(1)]).parse(dir);
  const order = { sortOrder: "ASC", createdAt: "ASC" } as const;
  let all: { id: string }[];
  let save: (id: string, sortOrder: number) => Promise<unknown>;
  if (what === "branch") {
    const repo = await branchRepo();
    all = await repo.find({ order });
    save = (rid, sortOrder) => repo.update({ id: rid }, { sortOrder });
  } else if (what === "area") {
    const repo = await areaRepo();
    const row = await repo.findOneBy({ id: key });
    if (!row) return { ok: false };
    all = await repo.find({ where: { branchId: row.branchId }, order });
    save = (rid, sortOrder) => repo.update({ id: rid }, { sortOrder });
  } else {
    const repo = await tableRepo();
    const row = await repo.findOneBy({ id: key });
    if (!row) return { ok: false };
    all = await repo.find({ where: { areaId: row.areaId }, order });
    save = (rid, sortOrder) => repo.update({ id: rid }, { sortOrder });
  }
  const i = all.findIndex((r) => r.id === key);
  const j = i + step;
  if (i < 0 || j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  // renumber the whole list, so equal sort orders can't get stuck
  await Promise.all(all.map((r, n) => save(r.id, (n + 1) * 10)));
  const moved = await findRow(what, key);
  await audit(staff, "location.reordered", moved ? await describe(what, moved) : null, { kind: what, dir: step === -1 ? "up" : "down" });
  done();
  return { ok: true };
}

/**
 * Deletes a branch (with its rooms and tables), a room (with its tables) or a
 * table. Responses stay, with the names they were given.
 */
export async function deleteLocation(k: LocationKind, id: string) {
  const staff = await requireStaff("feedback.manage");
  const what = kind.parse(k);
  const row = await findRow(what, id);
  if (!row) return { ok: true };
  const column = what === "branch" ? "branchId" : what === "area" ? "areaId" : "tableId";
  const responses = await (await feedbackRepo()).countBy({ [column]: row.id });
  let tables = what === "table" ? 1 : 0;
  if (what === "branch") {
    const areas = await (await areaRepo()).findBy({ branchId: row.id });
    tables = areas.length ? await (await tableRepo()).countBy(areas.map((a) => ({ areaId: a.id }))) : 0;
  } else if (what === "area") tables = await (await tableRepo()).countBy({ areaId: row.id });
  // Rooms and tables go with it (ON DELETE CASCADE); responses keep their names (ON DELETE SET NULL).
  const repo = (await repoFor(what)) as unknown as { delete: (w: object) => Promise<unknown> };
  const target = await describe(what, row);
  await repo.delete({ id: row.id });
  await audit(staff, `location.${what}_deleted`, target, { tables, responses });
  done();
  return { ok: true };
}
