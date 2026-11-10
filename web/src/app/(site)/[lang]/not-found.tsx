import { NotFoundPage } from "@/components/site/not-found-page";

// Shown inside the localized layout (header and footer) for unknown lots,
// posts, regions and any address under /{locale} that matches no page.
// Text: admin → Page text → Page not found. Photo: Website → Photos.
export default function NotFound() {
  return <NotFoundPage />;
}
