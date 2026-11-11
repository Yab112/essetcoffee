import { invalidate } from "@api/core/cache";
import { audit } from "@api/lib/access/staff";
import { getDb, settingRepo } from "@api/lib/db";
import { DEFAULT_MENU_SETTINGS, type MenuSettings } from "@api/lib/db/menu-entities";
import { TAGS } from "@eset/core/cache-tags";
import { cafeNow, HHMM, toMinutes, type CafeNow } from "@eset/core/menu-time";

// Runs once a minute (api/src/index.ts), in café time:
//
// - When the café's date changes, the website's cached menu is refreshed, so
//   seasonal items and offers start and end on the right day.
// - At the "daily sold-out reset" time (Café → Menu settings), every item
//   marked sold out becomes available again. Once a day: the date of the last
//   reset is kept in the settings row "menu.soldOutReset", and only the
//   instance that moves it forward does the reset.

/** A reset is still done if the API was busy or restarting, up to this long after the set time. */
const WINDOW_MIN = 30;

let lastDate: string | null = null;

export async function menuTick(now: CafeNow = cafeNow()) {
  if (lastDate && lastDate !== now.date) invalidate(TAGS.menu);
  lastDate = now.date;
  return resetSoldOut(now);
}

export async function resetSoldOut(now: CafeNow): Promise<number | null> {
  const row = await (await settingRepo()).findOneBy({ key: "menu" });
  const s: MenuSettings = { ...DEFAULT_MENU_SETTINGS, ...((row?.value ?? {}) as Partial<MenuSettings>) };
  if (!s.soldOutResetAt || !HHMM.test(s.soldOutResetAt)) return null;
  const since = now.minutes - toMinutes(s.soldOutResetAt);
  if (since < 0 || since >= WINDOW_MIN) return null;

  const db = await getDb();
  // claim today's reset; a second instance (or a second tick) gets no row back
  const claimed: unknown[] = await db.query(
    `INSERT INTO settings (key, value, updated_at) VALUES ('menu.soldOutReset', $1::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
     WHERE settings.value->>'date' IS DISTINCT FROM $2
     RETURNING key`,
    [JSON.stringify({ date: now.date }), now.date],
  );
  if (!claimed.length) return null;

  // TypeORM answers an UPDATE with [rows, count]
  const [, count] = (await db.query(`UPDATE menu_items SET available = true, updated_at = now() WHERE available = false`)) as [unknown[], number];
  await audit(null, "menu.sold_out_reset", null, { at: s.soldOutResetAt, items: count });
  if (count) invalidate(TAGS.menu);
  return count;
}
