import { MenuScreen } from "@/components/menu/menu-screen";

// The guest menu: what the table QR code opens (Admin → Café → Menu QR code).
// Phone first, English or Amharic. Cached, and refreshed on every admin save,
// so "sold out" switched in the admin shows at once.
//
// This is the English list. /menu?lang=am and /menu?item=<id> are served by
// v/[lang]/[item] (see proxy.ts).

export const metadata = { title: "Menu", description: "Our café menu." };

export default function MenuPage() {
  return <MenuScreen lang="en" itemId={null} />;
}
