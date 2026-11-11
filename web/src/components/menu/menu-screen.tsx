import { redirect } from "next/navigation";
import { getMenuDay, getPublicMenu, getPublicMenuSettings } from "@/lib/data/menu";
import { MenuView } from "./menu-view";
import { menuHref, type Lang } from "./text";

/** The whole guest menu, from cached data: nothing here waits on the visitor. */
export async function MenuScreen({ lang, itemId }: { lang: Lang; itemId: string | null }) {
  const [menu, settings, day] = await Promise.all([getPublicMenu(), getPublicMenuSettings(), getMenuDay()]);
  // a link to an item that is no longer on the menu shows the list
  if (itemId && !menu.some((s) => s.items.some((i) => i.id === itemId))) redirect(menuHref(lang));
  return <MenuView menu={menu} settings={settings} lang={lang} itemId={itemId} day={day} />;
}
