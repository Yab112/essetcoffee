import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import { Arrow, ArrowUpRight } from "@/components/site/icons";
import Link from "next/link";
import { InquiryForm } from "@/components/site/inquiry-form";
import { getCoffees, getOrigins, getSettings } from "@/lib/data/site";
import { tr } from "@eset/shared/i18n/config";
import { countryOptions } from "@eset/shared/inquiry/options";
import { getDictionary, resolveLocale } from "@/lib/i18n";
import { localeAlternates } from "@/lib/i18n/metadata";
import { href } from "@eset/shared/i18n/paths";
import { getMedia } from "@/lib/content/media";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return { title: t.contact.title, description: t.contact.intro, alternates: localeAlternates(locale, "/contact") };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const locale = await resolveLocale(params);
  const [t, settings, m, coffees, origins] = await Promise.all([getDictionary(locale), getSettings(), getMedia(), getCoffees(), getOrigins()]);
  const c = t.contact;
  const { contact } = settings;
  const wa = contact.whatsapp?.replace(/[^\d]/g, "");

  return (
    <div className="wrap pt-[calc(var(--header-h)+2rem)] pb-20 md:pt-[calc(var(--header-h)+3.5rem)] md:pb-24">
      <div className="grid gap-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <div className="hero-in">
            <p className="eyebrow">{t.nav.contact}</p>
            <h1 className="mt-5 font-display text-display-lg text-balance">{c.title}</h1>
            <p className="mt-8 max-w-xl text-lead text-ink-soft">{c.intro}</p>
          </div>
          <div className="mt-10 md:mt-14">
            <InquiryForm
              locale={locale}
              t={c}
              processLabels={t.process}
              newsletterLabel={t.newsletter.inquiryOptIn}
              offerHref={href(locale, "/coffees")}
              meetingHref={href(locale, "/meeting")}
              calendlyUrl={/^https:\/\/(www\.)?calendly\.com\//.test(contact.calendly ?? "") ? contact.calendly : null}
              lotOptions={coffees
                .filter((x) => x.status !== "sold_out")
                .map((x) => ({
                  code: x.lotCode,
                  name: tr(x.name, locale) || x.lotCode,
                  process: t.process[x.process] ?? x.process,
                  grade: x.grade,
                  region: x.origin ? tr(x.origin.name, locale) : "",
                }))}
              regions={origins.map((o) => ({ slug: o.slug, name: tr(o.name, locale) || o.slug }))}
              countries={countryOptions(locale)}
            />
          </div>
        </div>

        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <div className="photo hidden aspect-[4/5] lg:block">
              <Img src={m["contact.photo"]} fill sizes="(min-width: 1024px) 30vw, 100vw" className="object-cover" />
            </div>
            <Link
              href={href(locale, "/meeting")}
              className="group mt-8 flex items-center justify-between gap-4 border-y border-line py-5 text-[0.95rem] font-semibold"
            >
              <span>
                <span className="block font-display text-2xl font-normal">{t.nav.meeting}</span>
                <span className="mt-1 block text-sm font-normal text-ink-soft">{c.meetingPrompt}</span>
              </span>
              <Arrow className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
            <h2 className="eyebrow mt-10">{c.direct}</h2>
            <dl className="mt-4 border-t border-line text-sm">
              {contact.email && (
                <div className="flex justify-between gap-4 border-b border-line py-4">
                  <dt className="text-ink-mute">{c.email_label}</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`} className="link">
                      {contact.email}
                    </a>
                  </dd>
                </div>
              )}
              {contact.phone && (
                <div className="flex justify-between gap-4 border-b border-line py-4">
                  <dt className="text-ink-mute">{c.phone_label}</dt>
                  <dd dir="ltr" className="num">
                    <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="link">
                      {contact.phone}
                    </a>
                  </dd>
                </div>
              )}
              {wa && (
                <div className="flex justify-between gap-4 border-b border-line py-4">
                  <dt className="text-ink-mute">{c.whatsapp_label}</dt>
                  <dd>
                    <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
                      wa.me/{wa} <ArrowUpRight className="size-3" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            {contact.offices.length > 0 && (
              <>
                <h2 className="eyebrow mt-10">{c.offices}</h2>
                <ul className="mt-4 grid grid-cols-2 gap-6">
                  {contact.offices.map((o) => (
                    <li key={o.city}>
                      <p className="font-display text-2xl">{o.city}</p>
                      <p className="mt-1 text-sm text-ink-mute">{o.country}</p>
                      {o.address && <p className="mt-2 text-sm whitespace-pre-line text-ink-soft">{o.address}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
