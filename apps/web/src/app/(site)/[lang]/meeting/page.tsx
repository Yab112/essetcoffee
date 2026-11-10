import type { Metadata } from "next";
import Link from "next/link";
import { CalendlyEmbed } from "@/components/site/calendly-embed";
import { Arrow } from "@/components/site/icons";
import { Img } from "@/components/site/img";
import { Rich, plainText } from "@/components/site/parts";
import { getMedia } from "@/lib/content/media";
import { getSettings } from "@/lib/data/site";
import { getDictionary, resolveLocale } from "@/lib/i18n";
import { localeAlternates } from "@/lib/i18n/metadata";
import { href } from "@eset/shared/i18n/paths";

export async function generateMetadata({ params }: PageProps<"/[lang]/meeting">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return { title: t.meeting.title, description: plainText(t.meeting.intro), alternates: localeAlternates(locale, "/meeting") };
}

export default async function MeetingPage({ params }: PageProps<"/[lang]/meeting">) {
  const locale = await resolveLocale(params);
  const [t, settings, m] = await Promise.all([getDictionary(locale), getSettings(), getMedia()]);
  const mt = t.meeting;
  const { contact } = settings;
  const photo = m["meeting.photo"];
  const calendly = /^https:\/\/(www\.)?calendly\.com\//.test(contact.calendly ?? "") ? contact.calendly : "";

  return (
    <>
      <section className="wrap pt-[calc(var(--header-h)+2rem)] pb-10 md:pt-[calc(var(--header-h)+3.5rem)] md:pb-14">
        <div className="hero-in grid gap-8 md:grid-cols-12 md:items-end">
          <div className={photo ? "md:col-span-7" : "md:col-span-10"}>
            <p className="eyebrow">{mt.title}</p>
            <h1 className="mt-4 font-display text-display-lg text-balance">
              <Rich text={mt.heading} />
            </h1>
            <p className="mt-6 max-w-2xl text-lead text-ink-soft">{mt.intro}</p>
          </div>
          {/* Photo slot "Book a meeting → Photo beside the heading"; without one the heading takes the row. */}
          {photo && (
            <div className="photo aspect-[16/10] md:col-span-4 md:col-start-9 md:aspect-[4/5]">
              <Img src={photo} fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-mist">
        <div className="wrap grid gap-14 py-14 md:py-20 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <h2 className="reveal eyebrow">{mt.expectTitle}</h2>
            <ol className="mt-6 border-t border-line" data-stagger>
              {mt.expect.map((e, i) => (
                <li key={e.title} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-line py-5">
                  <span className="num font-display text-lg text-forest italic">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-display text-[1.35rem] leading-tight">{e.title}</h3>
                    <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">{e.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            {contact.offices.length > 0 && (
              <div className="reveal mt-10">
                <h2 className="eyebrow">{mt.offices}</h2>
                <ul className="mt-4 grid grid-cols-2 gap-6">
                  {contact.offices.map((o) => (
                    <li key={o.city}>
                      <p className="font-display text-2xl">{o.city}</p>
                      <p className="mt-1 text-sm text-ink-soft">{o.country}</p>
                      {o.address && <p className="mt-2 text-sm whitespace-pre-line text-ink-soft">{o.address}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="reveal mt-10 text-sm text-ink-soft">
              <p className="eyebrow">{mt.direct}</p>
              <p className="mt-3 space-x-4 rtl:space-x-reverse">
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="link text-ink">
                    {contact.email}
                  </a>
                )}
                <Link href={href(locale, "/contact")} className="link text-ink">
                  {t.nav.contact}
                </Link>
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 lg:col-start-5" id="book">
            {calendly ? (
              <>
                <div className="reveal mb-6 flex flex-wrap items-end justify-between gap-4">
                  <h2 className="font-display text-display-sm">{mt.calendarTitle}</h2>
                  <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{mt.calendarBody}</p>
                </div>
                <CalendlyEmbed url={calendly} title={mt.calendarTitle} showLabel={mt.show} loadingLabel={mt.loading} openLabel={mt.open} />
              </>
            ) : (
              <div className="bg-paper p-6 md:p-10">
                <h2 className="font-display text-display-sm">{mt.noCalendarTitle}</h2>
                <p className="mt-3 max-w-xl leading-relaxed text-ink-soft">{mt.noCalendarBody}</p>
                <Link href={href(locale, "/contact?type=meeting")} className="btn btn-primary mt-8">
                  {t.contact.kinds.meeting} <Arrow />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
