import Link from "next/link";
import type { Origin } from "@/lib/db/content-entities";
import type { Dictionary } from "@/lib/i18n";
import { fmt, splitNotes, tr, type Locale } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { EthiopiaMap } from "./ethiopia-map";
import { Arrow } from "./icons";
import { Img } from "./img";
import { Altitude, harvestWindow, Meter, Rich } from "./parts";
import { RegionTrack } from "./region-track";

// Home page "regions" section. One markup, two layouts (site.css, `.rx`):
// - pinned: the section stays on screen and vertical scrolling slides a
//   horizontal track of region panels past (region-track.tsx);
// - stacked: the same panels one under another (phones, short screens,
//   reduced motion, no JavaScript).

const pad = (n: number) => String(n).padStart(2, "0");

export function RegionExplorer({
  origins,
  lotsByOrigin,
  locale,
  t,
}: {
  origins: Origin[];
  lotsByOrigin: Map<string, number>;
  locale: Locale;
  t: Dictionary;
}) {
  const h = t.home;
  const o_ = t.origins;
  const mapRegions = origins.map((o) => ({ name: tr(o.name, locale), lat: o.lat, lng: o.lng }));

  return (
    <RegionTrack className="rx bg-paper">
      <div className="rx-frame">
        <div className="rx-viewport">
          <ol className="rx-track">
            {/* Intro panel */}
            <li className="rx-intro-panel">
              <div className="section-rule reveal">
                <p className="eyebrow">{h.originsLabel}</p>
                <span className="num ms-auto font-display text-sm text-ink-mute italic">03</span>
              </div>
              <h2 className="reveal mt-8 font-display text-display-md text-balance">
                <Rich text={h.originsTitle} />
              </h2>
              <p className="reveal mt-5 max-w-md leading-relaxed text-ink-soft">{h.originsBody}</p>
              <p aria-hidden className="rx-hint mt-10 items-center gap-3 text-xs font-semibold tracking-[0.14em] text-forest uppercase">
                {h.scrollCue} <Arrow />
              </p>
            </li>

            {origins.map((o, i) => {
              const n = lotsByOrigin.get(o.id) ?? 0;
              const notes = splitNotes(o.profile, locale);
              return (
                <li key={o.id} className="rx-panel" data-variant={i % 3} data-panel={i + 1}>
                  <div className="rx-photo photo">
                    {o.image && (
                      <Img
                        src={o.image}
                        fill
                        loading={i < 2 ? "eager" : "lazy"}
                        sizes="(min-width: 900px) 45vw, (min-width: 768px) 45vw, 100vw"
                        className="rx-photo-img object-cover"
                      />
                    )}
                  </div>
                  <div className="rx-text">
                    <p className="num text-sm text-ink-mute">
                      <bdi dir="ltr">
                        {pad(i + 1)} / {pad(origins.length)}
                      </bdi>
                    </p>
                    <h3 className="rx-name mt-2 font-display">{tr(o.name, locale)}</h3>
                    <p className="eyebrow mt-3">{tr(o.zone, locale) || tr(o.name, locale)}</p>
                    {notes.length > 0 && <p className="mt-4 font-display text-[1.35rem] leading-snug text-ink-soft italic">{notes.join(" · ")}</p>}
                    <div className="mt-5 grid grid-cols-[1fr_auto] items-start gap-6">
                      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
                        <dt className="text-ink-mute">{t.common.altitude}</dt>
                        <dd>
                          <Altitude min={o.altitudeMin} max={o.altitudeMax} unit={t.common.masl} />
                        </dd>
                        <dt className="text-ink-mute">{o_.harvestWindow}</dt>
                        <dd>{harvestWindow(o.harvestMonths, t.months)}</dd>
                        <dt className="text-ink-mute">{o_.processes}</dt>
                        <dd>{o.processes.map((p) => t.process[p as keyof typeof t.process] ?? p).join(", ") || "—"}</dd>
                        <dt className="text-ink-mute">{o_.grades}</dt>
                        <dd className="num">{o.grades ?? "—"}</dd>
                        <dt className="text-ink-mute">{o_.acidity}</dt>
                        <dd className="self-center">
                          <Meter value={o.acidity} label={o_.acidity} />
                        </dd>
                        <dt className="text-ink-mute">{o_.body}</dt>
                        <dd className="self-center">
                          <Meter value={o.body} label={o_.body} />
                        </dd>
                      </dl>
                      <EthiopiaMap regions={mapRegions} active={i} labels="none" dot={9} className="w-24 lg:w-28" />
                    </div>
                    <Link
                      href={href(locale, `/origins/${o.slug}`)}
                      className={`group mt-6 inline-flex min-h-11 items-center gap-2 text-[0.95rem] font-semibold ${n ? "text-forest" : "text-ink"}`}
                    >
                      <span className="link-static">{n ? fmt(o_.lotsOnOffer, { n }) : tr(o.name, locale)}</span>
                      <Arrow />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Progress rail (pinned layout only). */}
        <div className="rx-rail wrap">
          <div className="flex items-center gap-6 border-t border-line pt-3">
            <span className="num shrink-0 text-sm font-semibold text-forest" data-rx-count dir="ltr" aria-hidden>
              {pad(0)} / {pad(origins.length)}
            </span>
            <ol className="flex min-w-0 flex-1 items-center justify-between gap-2">
              {origins.map((o, i) => (
                <li key={o.id}>
                  <button type="button" data-tick={i + 1} className="rx-tick cursor-pointer text-[0.78rem] whitespace-nowrap" tabIndex={-1}>
                    {tr(o.name, locale)}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <span className="rx-bar" aria-hidden>
            <i />
          </span>
        </div>
      </div>
    </RegionTrack>
  );
}
