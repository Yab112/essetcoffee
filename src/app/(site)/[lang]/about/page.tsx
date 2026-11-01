import type { Metadata } from "next";
import Image from "next/image";
import { PageIntro, SectionHead } from "@/components/site/parts";
import { getSettings, getTeam } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { PHOTOS } from "@/lib/photos";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.about.title,
    description: t.about.intro,
    alternates: {
      canonical: href(locale, "/about"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/about")])),
    },
  };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const locale = await resolveLocale(params);
  const [t, team, settings] = await Promise.all([getDictionary(locale), getTeam(), getSettings()]);
  const a = t.about;

  return (
    <>
      <PageIntro label={t.nav.about} title={a.title} body={a.intro} />

      {/* Story */}
      <section className="wrap pb-24 md:pb-36">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="reveal-img photo aspect-[4/5] md:col-span-7 md:aspect-[7/6]">
            <Image src={PHOTOS.founderPicking} alt="" fill priority sizes="(min-width: 768px) 58vw, 100vw" className="object-cover" />
          </div>
          <div className="reveal-img photo hidden aspect-[3/4] self-end md:col-span-4 md:col-start-9 md:block">
            <Image src={PHOTOS.founderBaskets} alt="" fill sizes="33vw" className="object-cover" />
          </div>
        </div>

        <div className="mt-20 grid gap-12 md:mt-28 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <p className="reveal eyebrow">{a.storyLabel}</p>
            <h2 className="reveal mt-5 font-display text-display-md text-balance">{a.storyTitle}</h2>
          </div>
          <div className="reveal space-y-6 md:col-span-6 md:col-start-7">
            {a.story.map((p, i) => (
              <p key={i} className={i === 0 ? "text-lead" : "leading-relaxed text-ink-soft"}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-mist py-24 md:py-32">
        <div className="wrap grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <h2 className="reveal font-display text-display-md text-balance">{a.valuesTitle}</h2>
            <div className="reveal-img photo mt-10 hidden aspect-[4/3] md:block">
              <Image src={PHOTOS.elders} alt="" fill sizes="30vw" className="object-cover" />
            </div>
          </div>
          <ol className="md:col-span-7 md:col-start-6">
            {a.values.map((v, i) => (
              <li key={v.title} className="reveal grid grid-cols-[3rem_1fr] gap-x-4 border-t border-line py-8 last:border-b md:grid-cols-[4rem_1fr]">
                <span className="num pt-2 text-xs text-ink-mute">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-display text-[1.9rem] leading-tight">{v.title}</h3>
                  <p className="mt-3 max-w-lg leading-relaxed text-ink-soft">{v.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Impact */}
      <section className="bg-cream">
        <div className="wrap grid items-center gap-12 py-24 md:grid-cols-12 md:gap-8 md:py-32">
          <div className="grid grid-cols-2 gap-4 md:col-span-6">
            <div className="reveal-img photo aspect-[3/4]">
              <Image src={PHOTOS.sorting} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="reveal-img photo mt-16 aspect-[3/4]">
              <Image src={PHOTOS.community} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
          </div>
          <div className="reveal md:col-span-5 md:col-start-8">
            <p className="eyebrow">{a.impactLabel}</p>
            <h2 className="mt-5 font-display text-display-md text-balance">{a.impactTitle}</h2>
            <p className="mt-8 max-w-md text-lead text-ink-soft">{a.impactBody}</p>
          </div>
        </div>
      </section>

      {/* Team */}
      {team.length > 0 && (
        <section className="wrap py-24 md:py-32">
          <SectionHead label={t.nav.about} title={a.teamTitle} />
          <ul className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 md:mt-20">
            {team.map((m) => (
              <li key={m.id} className="reveal">
                <div className="photo aspect-[4/5]">
                  {m.photo ? (
                    <Image src={m.photo} alt={m.name} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-[5rem] text-forest/40">{initials(m.name)}</div>
                  )}
                </div>
                <h3 className="mt-6 font-display text-[1.9rem] leading-tight">{m.name}</h3>
                <p className="eyebrow mt-2">{tr(m.role, locale)}</p>
                {tr(m.bio, locale) && <p className="mt-4 max-w-md leading-relaxed text-ink-soft">{tr(m.bio, locale)}</p>}
                {(m.markets || m.email) && (
                  <div className="mt-4 space-y-1 text-sm">
                    {m.markets && <p className="text-ink-mute">{m.markets}</p>}
                    {m.email && (
                      <a href={`mailto:${m.email}`} className="link">
                        {m.email}
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Offices */}
      {settings.contact.offices.length > 0 && (
        <section className="border-t border-line">
          <div className="wrap grid gap-12 py-24 md:grid-cols-12 md:gap-8 md:py-32">
            <h2 className="reveal font-display text-display-md md:col-span-4">{a.officesTitle}</h2>
            <ul className="grid gap-px bg-line sm:grid-cols-2 md:col-span-7 md:col-start-6">
              {settings.contact.offices.map((o) => (
                <li key={o.city} className="reveal bg-paper py-8 sm:pe-8 sm:[&:nth-child(even)]:ps-8">
                  <p className="font-display text-[2.4rem] leading-none">{o.city}</p>
                  <p className="mt-3 text-ink-soft">{o.country}</p>
                  {o.address && <p className="mt-3 text-sm whitespace-pre-line text-ink-mute">{o.address}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
