import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsletterTokenForm } from "@/components/site/newsletter-token-form";
import { getDictionary, resolveLocale } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";

export async function generateMetadata({ params }: PageProps<"/[lang]/newsletter/confirm">): Promise<Metadata> {
  const t = await getDictionary(await resolveLocale(params));
  return { title: t.newsletter.confirm.title, robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<"/[lang]/newsletter/confirm">) {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<section className="wrap min-h-[70vh] pt-[calc(var(--header-h)+4rem)]" />}>
      <NewsletterTokenForm kind="confirm" labels={t.newsletter.confirm} homeHref={href(locale)} backLabel={t.newsletter.back} />
    </Suspense>
  );
}
