import { getMenuDay, getPublicMenu, getPublicMenuSettings } from "@/lib/data/menu";
import { MenuView } from "./menu-view";
import type { Lang } from "./text";

/**
 * The whole guest menu, from cached data: nothing here waits on the visitor.
 * A link to an item that is no longer on the menu simply shows the list.
 */
export async function MenuScreen({ lang, itemId }: { lang: Lang; itemId: string | null }) {
  const [menu, settings, day] = await Promise.all([getPublicMenu(), getPublicMenuSettings(), getMenuDay()]);
  return <MenuView menu={menu} settings={settings} lang={lang} itemId={itemId} day={day} />;
}
