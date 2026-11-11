import { notFound } from "next/navigation";
import { MenuScreen } from "@/components/menu/menu-screen";

// The guest menu in one language with one item open: /menu?lang=am&item=<id>
// lands here (proxy.ts). "-" means no item is open. The two lists are built
// ahead; a page with an item open is built on its first visit and then kept,
// which is allowed to block.
export const instant = false;

export const metadata = { title: "Menu", description: "Our café menu." };

export function generateStaticParams() {
  return [
    { lang: "en", item: "-" },
    { lang: "am", item: "-" },
  ];
}

export default async function MenuItemPage({ params }: PageProps<"/menu/v/[lang]/[item]">) {
  const { lang, item } = await params;
  if (lang !== "en" && lang !== "am") notFound();
  return <MenuScreen lang={lang} itemId={item === "-" ? null : item} />;
}
