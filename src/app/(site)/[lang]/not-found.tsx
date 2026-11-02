import Link from "next/link";
import { Arrow } from "@/components/site/icons";
import { getDictionary } from "@/lib/i18n";

// Rendered inside the localized layout. The locale isn't passed to
// not-found, so this uses the English text (editable in the admin under
// Page text → Page not found) with a link home.
export default async function NotFound() {
  const t = await getDictionary("en");
  return (
    <section className="wrap flex min-h-[80vh] flex-col justify-center pt-[var(--header-h)]">
      <p className="eyebrow">404</p>
      <h1 className="mt-5 font-display text-display-lg">{t.notFound.title}</h1>
      <p className="mt-6 max-w-md text-lead text-ink-soft">{t.notFound.body}</p>
      <Link href="/" className="btn btn-primary mt-10 self-start">
        {t.notFound.home} <Arrow />
      </Link>
    </section>
  );
}
