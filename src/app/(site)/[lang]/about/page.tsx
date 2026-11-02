import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import { LeafBackdrop } from "@/components/site/leaf-backdrop";
import { PhotoHero, SectionHead } from "@/components/site/parts";
import { getSettings, getTeam } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { getMedia } from "@/lib/content/media";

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
  const [t, team, settings, m] = await Promise.all([getDictionary(locale), getTeam(), getSettings(), getMedia()]);
  const a = t.about;

  return (
    <>
      <PhotoHero label={t.nav.about} title={a.title} body={a.intro} image={m["about.hero"]} />

      {/* Facts over a green leaf photograph, continuing the hero */}
      <section className="relative isolate overflow-hidden text-paper">
        <LeafBackdrop src={m["about.facts"]} />
        <dl className="wrap grid grid-cols-2 md:grid-cols-4">
          {[
            { v: String(settings.facts.tradingSince), l: `${t.common.since} · ${t.home.factsTrading}` },
            { v: String(settings.facts.coffeeSince), l: `${t.common.since} · ${t.home.factsCoffee}` },
            { v: String(settings.facts.farmHectares), l: t.home.factsFarm },
            { v: t.home.factsOfficesValue, l: t.home.factsOffices, small: true },
          ].map((f, i) => (
            <div
              key={f.l}
              className={`reveal py-8 md:py-10 ${i % 2 ? "ps-6 md:ps-8" : ""} ${i > 0 ? "md:border-s md:border-white/12 md:ps-8" : ""} ${i < 2 ? "border-b border-white/12 md:border-b-0" : ""}`}
            >
              <dt className="eyebrow text-forest-300!">{f.l}</dt>
              <dd className={`num mt-4 font-display ${f.small ? "text-[1.6rem] leading-tight italic md:text-[2rem]" : "text-[3rem] leading-none md:text-[4.25rem]"}`}>
                {f.v}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Story: the words first, the founder's photo full height beside them */}
      <section className="grid md:grid-cols-12">
        <div className="wrap py-14 md:col-span-7 md:py-20 md:pe-12 lg:pe-20">
          <div className="section-rule reveal">
            <p className="eyebrow">{a.storyLabel}</p>
          </div>
          <h2 className="reveal mt-8 max-w-2xl font-display text-display-md text-balance">{a.storyTitle}</h2>
          <div className="reveal mt-8 grid gap-6 lg:grid-cols-2 lg:gap-10">
            {a.story.map((p, i) => (
              <p key={i} className={i === 0 ? "text-lead lg:col-span-2" : "leading-relaxed text-ink-soft"}>
                {p}
              </p>
            ))}
          </div>
        </div>
        <div className="reveal-img photo relative aspect-[4/3] md:col-span-5 md:aspect-auto">
          <Img src={m["about.story"]} fill sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" />
          <div className="photo absolute start-6 bottom-6 hidden aspect-[4/3] w-[42%] border-[6px] border-paper lg:block">
            <Img src={m["about.story2"]} fill sizes="18vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-mist py-14 md:py-20">
        <div className="wrap grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <h2 className="reveal font-display text-display-md text-balance">{a.valuesTitle}</h2>
            <div className="reveal-img photo mt-8 hidden aspect-[4/3] md:block">
              <Img src={m["about.values"]} fill sizes="30vw" className="object-cover" />
            </div>
          </div>
          <ol className="grid gap-x-8 sm:grid-cols-2 md:col-span-8 md:col-start-5">
            {a.values.map((v, i) => (
              <li key={v.title} className="reveal border-t border-ink/60 pt-5 pb-8">
                <p className="num font-display text-sm text-ink-mute italic">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 font-display text-[1.75rem] leading-tight">{v.title}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-ink-soft">{v.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Impact */}
      <section className="bg-cream">
        <div className="wrap grid items-center gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-24">
          <div className="grid grid-cols-2 gap-4 md:col-span-6">
            <div className="reveal-img photo aspect-[3/4]">
              <Img src={m["about.impact1"]} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="reveal-img photo mt-10 aspect-[3/4]">
              <Img src={m["about.impact2"]} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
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
        <section className="wrap py-14 md:py-20">
          <SectionHead label={t.nav.about} title={a.teamTitle} />
          <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 md:mt-12 lg:grid-cols-4">
            {team.map((m) => (
              <li key={m.id} className="reveal">
                <div className="photo aspect-[4/5]">
                  {m.photo ? (
                    <Img src={m.photo} alt={m.name} fill sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-[5rem] text-forest/40">{initials(m.name)}</div>
                  )}
                </div>
                <h3 className="mt-5 font-display text-[1.6rem] leading-tight">{m.name}</h3>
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
          <div className="wrap grid gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-24">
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
