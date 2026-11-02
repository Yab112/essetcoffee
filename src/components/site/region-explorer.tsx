import Link from "next/link";
import type { Origin } from "@/lib/db/content-entities";
import type { Dictionary } from "@/lib/i18n";
import { fmt, splitNotes, tr, type Locale } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { EthiopiaMap } from "./ethiopia-map";
import { Img } from "./img";
import { Altitude, harvestWindow, Meter, Rich } from "./parts";
import { RegionPin } from "./region-pin";

// Home page "regions" section. One markup, two layouts (site.css, `.rx`):
// - pinned: the whole frame stays on screen while the visitor scrolls through
//   a tall track; each step makes the next region active (region-pin.tsx);
// - stacked: every region is a row with its own small photo and facts
//   (phones, short screens, reduced motion, no JavaScript).

const pad = (n: number) => String(n).padStart(2, "0");

export function RegionExplorer({
  origins,
  lotsByOrigin,
  locale,
  t,
  overview,
}: {
  origins: Origin[];
  lotsByOrigin: Map<string, number>;
  locale: Locale;
  t: Dictionary;
  overview: string;
}) {
  const h = t.home;
  const processes = (o: Origin) => o.processes.map((p) => t.process[p as keyof typeof t.process] ?? p).join(", ") || "—";
  const onOffer = (o: Origin) => {
    const n = lotsByOrigin.get(o.id) ?? 0;
    return n ? fmt(t.origins.lotsOnOffer, { n }) : t.origins.noneOnOffer;
  };

  return (
    <RegionPin n={origins.length} className="rx bg-paper">
      <div className="rx-frame wrap py-14 md:py-20">
        <div className="grid w-full gap-10 md:grid-cols-12 md:gap-8">
          <div className="rx-left md:col-span-6">
            <div className="section-rule reveal">
              <p className="eyebrow">{h.originsLabel}</p>
              <span className="rx-count num ms-auto text-sm font-semibold text-forest" data-rx-count aria-hidden>
                {pad(1)} / {pad(origins.length)}
              </span>
              <span className="rx-index num ms-auto font-display text-sm text-ink-mute italic">03</span>
            </div>
            <h2 className="rx-title reveal mt-8 font-display text-display-md text-balance">
              <Rich text={h.originsTitle} />
            </h2>
            <p className="rx-intro reveal mt-4 max-w-md leading-relaxed text-ink-soft">{h.originsBody}</p>

            <div className="rx-track relative mt-8 md:mt-10">
              <span className="rx-progress" aria-hidden>
                <i />
              </span>
              <span className="rx-marker" aria-hidden />
              <ol className="rx-list">
                {origins.map((o, i) => (
                  <li key={o.id} className="border-t border-line last:border-b">
                    <Link
                      href={href(locale, `/origins/${o.slug}`)}
                      className="rx-name grid grid-cols-[1.75rem_1fr_auto] items-baseline gap-x-4 py-5"
                    >
                      <span className="rx-num num text-xs text-ink-mute">{pad(i + 1)}</span>
                      <span className="font-display text-[2rem] leading-none">{tr(o.name, locale)}</span>
                      <span className="text-end text-sm text-ink-mute">
                        <Altitude min={o.altitudeMin} max={o.altitudeMax} unit="m" />
                      </span>
                    </Link>
                    {/* Stacked layout only: the region's own photo and facts. */}
                    <div className="rx-extra grid grid-cols-[6.5rem_1fr] gap-4 pb-6 sm:grid-cols-[10rem_1fr] md:grid-cols-[14rem_1fr] md:gap-6">
                      <div className="photo aspect-[4/3]">
                        {o.image && <Img src={o.image} fill sizes="(min-width: 768px) 14rem, (min-width: 640px) 10rem, 6.5rem" className="object-cover" />}
                      </div>
                      <div className="min-w-0 text-sm">
                        <p className="font-display text-lg leading-snug">{splitNotes(o.profile, locale).slice(0, 4).join(" · ")}</p>
                        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-ink-soft">
                          <dt className="text-ink-mute">{t.origins.harvestWindow}</dt>
                          <dd>{harvestWindow(o.harvestMonths, t.months)}</dd>
                          <dt className="text-ink-mute">{t.origins.processes}</dt>
                          <dd>{processes(o)}</dd>
                        </dl>
                        <p className={`mt-2 font-semibold ${lotsByOrigin.get(o.id) ? "text-forest" : "text-ink-mute"}`}>{onOffer(o)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Pinned layout only: the panel that follows the active region. */}
          <div className="rx-panel md:col-span-6 lg:col-span-5 lg:col-start-8">
            <div className="rx-photos photo grid">
              {/* Every photo is layered in the frame from the start and only
                  transparent, so all of them load as the section nears and a
                  change of region swaps instantly. */}
              <div className="rx-layer relative" data-layer="0">
                <Img src={overview} fill sizes="(min-width: 1024px) 34vw, 45vw" className="object-cover" />
              </div>
              {origins.map((o, i) => (
                <div key={o.id} className="rx-layer relative" data-layer={i + 1}>
                  {o.image && <Img src={o.image} fill sizes="(min-width: 1024px) 34vw, 45vw" className="object-cover" />}
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-[8rem_1fr] gap-6 lg:grid-cols-[10rem_1fr]">
              <EthiopiaMap
                regions={origins.map((o) => ({ name: tr(o.name, locale), lat: o.lat, lng: o.lng }))}
                labels="none"
                dot={9}
                className="w-full"
              />
              <div className="rx-facts grid">
                {origins.map((o, i) => (
                  <div key={o.id} className="rx-layer" data-layer={i + 1}>
                    <p className="eyebrow">{tr(o.zone, locale) || tr(o.name, locale)}</p>
                    <p className="mt-2 font-display text-xl leading-snug">{splitNotes(o.profile, locale).join(" · ")}</p>
                    <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
                      <dt className="text-ink-mute">{t.origins.harvestWindow}</dt>
                      <dd>{harvestWindow(o.harvestMonths, t.months)}</dd>
                      <dt className="text-ink-mute">{t.origins.processes}</dt>
                      <dd>{processes(o)}</dd>
                      <dt className="text-ink-mute">{t.origins.grades}</dt>
                      <dd className="num">{o.grades ?? "—"}</dd>
                      <dt className="text-ink-mute">{t.origins.acidity}</dt>
                      <dd className="self-center">
                        <Meter value={o.acidity} label={t.origins.acidity} />
                      </dd>
                      <dt className="text-ink-mute">{t.origins.body}</dt>
                      <dd className="self-center">
                        <Meter value={o.body} label={t.origins.body} />
                      </dd>
                    </dl>
                    <p className={`mt-3 text-sm font-semibold ${lotsByOrigin.get(o.id) ? "text-forest" : "text-ink-mute"}`}>{onOffer(o)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </RegionPin>
  );
}
