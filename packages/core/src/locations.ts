// Table QR codes: the code format and how a table is named on the guest form,
// on the printed cards and in the admin. Pure, so every app can use it.

/** Table codes are 8 characters from this alphabet (no 0/o, 1/l/i). */
export const TABLE_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const TABLE_CODE_LENGTH = 8;
/** What a `t=` value must look like before it is looked up. */
export const TABLE_CODE_RE = /^[a-z0-9]{6,16}$/;

/** Lower-cased code from the address bar, or null if it can't be one. */
export function cleanTableCode(raw: string | string[] | null | undefined): string | null {
  const v = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  return v && TABLE_CODE_RE.test(v) ? v : null;
}

/** What the guest form shows for a scanned table code (names in English and Amharic). */
export type PublicTable = {
  code: string;
  table: { label: string; labelAm: string | null };
  area: { name: string; nameAm: string | null };
  branch: { name: string; nameAm: string | null };
};

/** "Table 12" for a number, otherwise the label as written ("Window 3"). */
export function tableName(label: string, labelAm: string | null | undefined, locale: "am" | "en" = "en") {
  if (locale === "am" && labelAm) return labelAm;
  return /^\d+[a-z]?$/i.test(label) ? `${locale === "am" ? "ጠረጴዛ" : "Table"} ${label}` : label;
}

/** "Table 12 · Garden · Bole" in the guest's language (Amharic names when given). */
export function placeLine(p: PublicTable, locale: "am" | "en") {
  const pick = (en: string, am: string | null) => (locale === "am" && am ? am : en);
  return [tableName(p.table.label, p.table.labelAm, locale), pick(p.area.name, p.area.nameAm), pick(p.branch.name, p.branch.nameAm)].join(" · ");
}
