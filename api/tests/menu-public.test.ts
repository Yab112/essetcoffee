// The guest menu's public answer, and the café-time helpers it relies on.
// No database: toPublicMenu is a plain function over rows.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INTERNAL_ITEM_FIELDS, toPublicMenu, type OriginRef } from "@api/lib/data/menu-public";
import type { MenuItem, MenuOptionGroup, MenuSection } from "@eset/core/types/menu";
import { cafeNow, daysText, hoursText, isOpen, nextOpen, nextOpenText, servedNow } from "@eset/core/menu-time";

const T0 = new Date("2026-01-01T00:00:00Z");

const section = (over: Partial<MenuSection> = {}): MenuSection => ({
  id: "00000000-0000-4000-8000-000000000001",
  name: "Hot coffee",
  nameAm: "ትኩስ ቡና",
  note: null,
  noteAm: null,
  photo: null,
  hours: null,
  visible: true,
  sortOrder: 10,
  createdAt: T0,
  ...over,
});

let n = 0;
const item = (over: Partial<MenuItem> = {}): MenuItem => ({
  id: `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`,
  sectionId: "00000000-0000-4000-8000-000000000001",
  name: "Macchiato",
  nameAm: "ማኪያቶ",
  description: "Espresso, a little milk",
  descriptionAm: null,
  details: null,
  detailsAm: null,
  price: 60,
  variants: [],
  promoPrice: null,
  promoFrom: null,
  promoTo: null,
  tags: [],
  photo: null,
  photos: [],
  optionGroupIds: [],
  allergens: [],
  spiceLevel: 0,
  calories: null,
  caffeine: null,
  originId: null,
  roast: null,
  temperature: null,
  featured: false,
  availableFrom: null,
  availableTo: null,
  hours: null,
  prepMinutes: null,
  pairingIds: [],
  code: "MAC-01",
  costPrice: 18.5,
  available: true,
  visible: true,
  sortOrder: 10,
  createdAt: T0,
  updatedAt: T0,
  ...over,
});

const milk: MenuOptionGroup = {
  id: "00000000-0000-4000-a000-000000000001",
  name: "Milk",
  nameAm: "ወተት",
  required: true,
  min: 1,
  max: 1,
  choices: [
    { label: "Whole", labelAm: null, priceDelta: 0 },
    { label: "Oat", labelAm: null, priceDelta: 20 },
  ],
  sortOrder: 10,
  createdAt: T0,
  updatedAt: T0,
};

const origins: OriginRef[] = [
  { id: "00000000-0000-4000-b000-000000000001", slug: "yirgacheffe", name: { en: "Yirgacheffe", am: "ይርጋጨፌ" }, published: true },
  { id: "00000000-0000-4000-b000-000000000002", slug: "draft", name: { en: "Draft region" }, published: false },
];

/** Every key anywhere in a JSON value. */
function keysOf(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) (out.add(k), keysOf(x, out));
  return out;
}

describe("public guest menu", () => {
  it("never contains the staff-only fields, even when they are set", () => {
    const items = [item(), item({ code: "X-2", costPrice: 1, variants: [{ label: "Large", price: 80 }], price: null }), item({ code: null, costPrice: null })];
    const out = toPublicMenu({ sections: [section()], items, groups: [milk], origins, today: "2026-11-11" });
    assert.equal(out[0].items.length, 3);
    const keys = keysOf(JSON.parse(JSON.stringify(out)));
    for (const k of [...INTERNAL_ITEM_FIELDS, "visible", "createdAt", "updatedAt", "optionGroupIds", "originId"]) assert.ok(!keys.has(k), `public menu leaks "${k}"`);
    assert.ok(!JSON.stringify(out).includes("MAC-01"), "the item code is in the payload");
    assert.ok(!JSON.stringify(out).includes("18.5"), "the cost price is in the payload");
  });

  it("leaves out hidden sections, hidden items and items out of season", () => {
    const hidden = section({ id: "00000000-0000-4000-8000-000000000002", visible: false });
    const items = [
      item({ name: "Shown" }),
      item({ name: "Hidden", visible: false }),
      item({ name: "Later", availableFrom: "2026-12-01" }),
      item({ name: "Over", availableTo: "2026-11-10" }),
      item({ name: "Last day", availableTo: "2026-11-11" }),
      item({ name: "In hidden section", sectionId: hidden.id }),
    ];
    const out = toPublicMenu({ sections: [section(), hidden], items, groups: [], origins, today: "2026-11-11" });
    assert.deepEqual(
      out.flatMap((s) => s.items.map((i) => i.name)),
      ["Shown", "Last day"],
    );
  });

  it("fills in option groups and the region, drops ended offers and pairings to hidden items", () => {
    const hidden = item({ name: "Hidden", visible: false });
    const cake = item({ name: "Cake" });
    const coffee = item({
      optionGroupIds: [milk.id, "00000000-0000-4000-a000-00000000ffff"],
      originId: origins[0].id,
      pairingIds: [cake.id, hidden.id],
      promoPrice: 50,
      promoTo: "2026-11-30",
      photo: "https://res.cloudinary.com/x/image/upload/v1/old.jpg",
    });
    const ended = item({ name: "Ended offer", promoPrice: 40, promoTo: "2026-11-01" });
    const draftOrigin = item({ name: "Draft origin", originId: origins[1].id });
    const notLower = item({ name: "Offer not lower", promoPrice: 999 });
    const out = toPublicMenu({ sections: [section()], items: [coffee, cake, hidden, ended, draftOrigin, notLower], groups: [milk], origins, today: "2026-11-11" });
    const got = out[0].items;
    const c = got.find((i) => i.id === coffee.id)!;
    assert.deepEqual(c.optionGroups.map((g) => g.name), ["Milk"]);
    assert.equal(c.optionGroups[0].choices[1].priceDelta, 20);
    assert.deepEqual(c.origin, { slug: "yirgacheffe", name: "Yirgacheffe", nameAm: "ይርጋጨፌ" });
    assert.deepEqual(c.pairingIds, [cake.id]);
    assert.equal(c.promoPrice, 50);
    // the old single photo still works
    assert.deepEqual(c.photos, ["https://res.cloudinary.com/x/image/upload/v1/old.jpg"]);
    assert.equal(got.find((i) => i.name === "Ended offer")!.promoPrice, null);
    assert.equal(got.find((i) => i.name === "Offer not lower")!.promoPrice, null);
    assert.equal(got.find((i) => i.name === "Draft origin")!.origin, null);
  });
});

describe("café time", () => {
  it("uses Addis Ababa time, whatever the server clock", () => {
    // 07:30 UTC is 10:30 in Addis Ababa (UTC+3), a Wednesday
    assert.deepEqual(cafeNow(new Date("2026-11-11T07:30:00Z")), { date: "2026-11-11", day: 3, minutes: 630 });
    // 22:30 UTC on the 10th is already the 11th in the café
    assert.equal(cafeNow(new Date("2026-11-10T22:30:00Z")).date, "2026-11-11");
  });

  it("knows when breakfast is served", () => {
    const breakfast = { days: [0, 1, 2, 3, 4, 5, 6], from: "07:00", to: "11:00" };
    const at = (iso: string) => cafeNow(new Date(iso));
    assert.equal(isOpen(breakfast, at("2026-11-11T04:00:00Z")), true); // 07:00
    assert.equal(isOpen(breakfast, at("2026-11-11T07:59:00Z")), true); // 10:59
    assert.equal(isOpen(breakfast, at("2026-11-11T08:00:00Z")), false); // 11:00
    assert.deepEqual(nextOpen(breakfast, at("2026-11-11T03:00:00Z")), { from: "07:00", inDays: 0, day: 3 });
    assert.deepEqual(nextOpen(breakfast, at("2026-11-11T09:00:00Z")), { from: "07:00", inDays: 1, day: 4 });
    assert.equal(nextOpenText({ from: "07:00", inDays: 0, day: 3 }), "from 7:00");
    assert.equal(nextOpenText({ from: "07:00", inDays: 1, day: 4 }, "am"), "ነገ ከ7:00 ጀምሮ");
    assert.equal(servedNow({ hours: breakfast }, null, at("2026-11-11T09:00:00Z")).open, false);
  });

  it("handles hours past midnight and some days only", () => {
    const late = { days: [5], from: "22:00", to: "02:00" }; // Friday night
    assert.equal(isOpen(late, { date: "", day: 5, minutes: 23 * 60 }), true);
    assert.equal(isOpen(late, { date: "", day: 6, minutes: 60 }), true); // Saturday 01:00
    assert.equal(isOpen(late, { date: "", day: 6, minutes: 23 * 60 }), false);
    assert.equal(daysText([1, 2, 3, 4, 5]), "Mon–Fri");
    assert.equal(daysText([6, 0]), "Sat, Sun");
    assert.equal(daysText([0, 1, 2, 3, 4, 5, 6]), "");
    assert.equal(hoursText({ days: [1, 2, 3, 4, 5], from: "07:00", to: "11:00" }), "Mon–Fri 7:00–11:00");
  });
});
