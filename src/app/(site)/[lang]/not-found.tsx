import Link from "next/link";
import { Arrow } from "@/components/site/icons";

// Rendered inside the localized layout. The locale isn't passed to
// not-found, so the copy is English with a link home.
export default function NotFound() {
  return (
    <section className="wrap flex min-h-[80vh] flex-col justify-center pt-[var(--header-h)]">
      <p className="eyebrow">404</p>
      <h1 className="mt-5 font-display text-display-lg">Page not found</h1>
      <p className="mt-6 max-w-md text-lead text-ink-soft">The page you’re looking for has moved or no longer exists.</p>
      <Link href="/" className="btn btn-primary mt-10 self-start">
        Back to home <Arrow />
      </Link>
    </section>
  );
}
