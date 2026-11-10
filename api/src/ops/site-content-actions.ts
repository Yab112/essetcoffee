import { proposeSiteContent } from "@api/lib/access/content-changes";
import { AccessError, requireStaff } from "@api/lib/access/staff";
import { COPY_SECTIONS, flattenSection } from "@api/lib/content/copy";
import { MEDIA_SLOTS } from "@api/lib/content/media";
import { getBaseDictionary, LOCALES, type Locale } from "@api/lib/i18n";
import type { SaveState } from "@api/ops/content-actions";

// Saving page text, photo slots and the logo. Each save asks for approval;
// only real differences from the built-in defaults are stored.

async function asked(run: () => Promise<{ kind: string; replaced?: boolean }>): Promise<SaveState> {
  try {
    const o = await run();
    if (o.kind === "waived") return { ok: true, message: "Saved." };
    return {
      ok: true,
      pending: true,
      message: o.replaced
        ? "Your earlier waiting change was replaced with this version. It goes live once someone approves it."
        : "Sent for approval. It goes live once a second person approves it.",
    };
  } catch (err) {
    if (err instanceof AccessError || (err instanceof Error && !("digest" in err))) return { error: err.message };
    throw err;
  }
}

export async function saveCopy(section: string, _: SaveState, f: FormData): Promise<SaveState> {
  const staff = await requireStaff("content.edit");
  const meta = COPY_SECTIONS.find((s) => s.key === section);
  if (!meta) return { error: "Unknown section." };
  const base = Object.fromEntries(
    await Promise.all(
      LOCALES.map(async (l) => {
        const d = (await getBaseDictionary(l)) as unknown as Record<string, unknown>;
        return [l, new Map(flattenSection(d[section]))] as const;
      }),
    ),
  ) as Record<Locale, Map<string, string>>;

  const value: Record<string, Partial<Record<Locale, string>>> = {};
  for (const [path] of base.en) {
    for (const l of LOCALES) {
      const v = String(f.get(`${path}.${l}`) ?? "").trim();
      if (!v || v.length > 4000) continue;
      if (v !== base[l].get(path)) (value[path] ??= {})[l] = v;
    }
  }
  return asked(() => proposeSiteContent(staff, `copy.${section}`, value, meta.label));
}

export async function saveMedia(_: SaveState, f: FormData): Promise<SaveState> {
  const staff = await requireStaff("content.edit");
  const value: Record<string, string | string[]> = {};
  const isUrl = (u: unknown): u is string => typeof u === "string" && /^https?:\/\/|^\//.test(u) && u.length < 600;
  for (const slot of MEDIA_SLOTS) {
    if (slot.kind === "list") {
      let urls: string[] = [];
      try {
        urls = (JSON.parse(String(f.get(slot.key) ?? "[]")) as unknown[]).filter(isUrl).slice(0, slot.max);
      } catch {
        continue;
      }
      // Stored only when it differs from the original list (an empty list means "no slideshow").
      if (JSON.stringify(urls) !== JSON.stringify(slot.fallback)) value[slot.key] = urls;
      continue;
    }
    if (slot.kind === "toggle") {
      const v = f.get(slot.key) === "true" ? "on" : "off";
      if (v !== slot.fallback) value[slot.key] = v;
      continue;
    }
    if (slot.kind === "video") {
      const v = String(f.get(slot.key) ?? "").trim();
      if (/^https:\/\/\S+$/.test(v) && v.length < 600) value[slot.key] = v;
      continue;
    }
    let url: string | undefined;
    try {
      url = (JSON.parse(String(f.get(slot.key) ?? "[]")) as string[])[0];
    } catch {
      url = undefined;
    }
    if (isUrl(url) && url !== slot.fallback) value[slot.key] = url;
  }
  return asked(() => proposeSiteContent(staff, "media", value));
}

export async function saveBrand(_: SaveState, f: FormData): Promise<SaveState> {
  const staff = await requireStaff("content.edit");
  const logo = String(f.get("logo") ?? "").trim();
  if (logo && !/^https?:\/\/|^\//.test(logo)) return { error: "The logo must be an uploaded image or a full link." };
  const style = f.get("style") === "original" ? "original" : "mono";
  const logoWidth = Math.max(1, Math.round(Number(f.get("logoWidth")) || 1400));
  const logoHeight = Math.max(1, Math.round(Number(f.get("logoHeight")) || 533));
  const value = logo ? { logo, style, logoWidth, logoHeight } : {};
  return asked(() => proposeSiteContent(staff, "brand", value));
}
