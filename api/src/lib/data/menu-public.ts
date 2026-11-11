import type { Localized } from "@eset/core/i18n/config";
import { itemPhotos } from "@eset/core/menu-format";
import { inSeason } from "@eset/core/menu-time";
import type {
  MenuHours,
  MenuItem,
  MenuOptionGroup,
  MenuSection,
  PublicMenuItem,
  PublicMenuSection,
  PublicOptionGroup,
  PublicOrigin,
} from "@eset/core/types/menu";

// What the guest menu (/menu) receives. Every field is picked by name, so a
// column added to the menu tables later stays out of the public answer until
// someone adds it here on purpose. No database imports: tests call it directly.

/** Staff-only item fields. They must never reach a guest. */
export const INTERNAL_ITEM_FIELDS = ["code", "costPrice"] as const;

export type OriginRef = { id: string; slug: string; name: Localized; published: boolean };

const hours = (h: MenuHours | null | undefined): MenuHours | null =>
  h && typeof h.from === "string" && typeof h.to === "string" ? { days: Array.isArray(h.days) ? h.days.filter((d) => Number.isInteger(d)) : [], from: h.from, to: h.to } : null;

const group = (g: MenuOptionGroup): PublicOptionGroup => ({
  id: g.id,
  name: g.name,
  nameAm: g.nameAm,
  required: g.required,
  min: g.min,
  max: g.max,
  choices: (g.choices ?? []).map((c) => ({ label: c.label, labelAm: c.labelAm ?? null, priceDelta: Number(c.priceDelta) || 0 })),
});

const origin = (o: OriginRef | undefined): PublicOrigin | null => (o?.published ? { slug: o.slug, name: o.name.en ?? o.slug, nameAm: o.name.am || null } : null);

/**
 * Visible sections with their visible, in-season items. Option groups and the
 * coffee region are filled in; offers that ended before `today` are left out.
 */
export function toPublicMenu(input: { sections: MenuSection[]; items: MenuItem[]; groups: MenuOptionGroup[]; origins: OriginRef[]; today: string }): PublicMenuSection[] {
  const { today } = input;
  const groups = new Map(input.groups.map((g) => [g.id, g]));
  const origins = new Map(input.origins.map((o) => [o.id, o]));
  const sections = input.sections.filter((s) => s.visible);
  const sectionIds = new Set(sections.map((s) => s.id));
  const items = input.items.filter((i) => i.visible && sectionIds.has(i.sectionId) && inSeason(i, today));
  const shown = new Set(items.map((i) => i.id));

  const item = (i: MenuItem): PublicMenuItem => {
    const photos = itemPhotos(i);
    const promo = i.promoPrice != null && i.price != null && i.promoPrice < i.price && !i.variants?.length && (!i.promoTo || i.promoTo >= today);
    return {
      id: i.id,
      sectionId: i.sectionId,
      name: i.name,
      nameAm: i.nameAm,
      description: i.description,
      descriptionAm: i.descriptionAm,
      details: i.details ?? null,
      detailsAm: i.detailsAm ?? null,
      price: i.price,
      variants: (i.variants ?? []).map((v) => ({ label: v.label, labelAm: v.labelAm ?? null, price: v.price, calories: v.calories ?? null })),
      promoPrice: promo ? i.promoPrice : null,
      promoFrom: promo ? i.promoFrom : null,
      promoTo: promo ? i.promoTo : null,
      tags: [...(i.tags ?? [])],
      photo: photos[0] ?? null,
      photos,
      allergens: [...(i.allergens ?? [])],
      spiceLevel: i.spiceLevel ?? 0,
      calories: i.calories ?? null,
      caffeine: i.caffeine ?? null,
      roast: i.roast ?? null,
      temperature: i.temperature ?? null,
      featured: !!i.featured,
      availableFrom: i.availableFrom ?? null,
      availableTo: i.availableTo ?? null,
      hours: hours(i.hours),
      prepMinutes: i.prepMinutes ?? null,
      pairingIds: (i.pairingIds ?? []).filter((id) => id !== i.id && shown.has(id)),
      available: i.available,
      optionGroups: (i.optionGroupIds ?? []).flatMap((id) => {
        const g = groups.get(id);
        return g && g.choices?.length ? [group(g)] : [];
      }),
      origin: i.originId ? origin(origins.get(i.originId)) : null,
    };
  };

  return sections
    .map((s) => ({
      id: s.id,
      name: s.name,
      nameAm: s.nameAm,
      note: s.note,
      noteAm: s.noteAm ?? null,
      photo: s.photo ?? null,
      hours: hours(s.hours),
      items: items.filter((i) => i.sectionId === s.id).map(item),
    }))
    .filter((s) => s.items.length > 0);
}
