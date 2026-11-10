import Link from "next/link";
import type { Origin } from "@eset/shared/types/content";
import type { Dictionary } from "@/lib/i18n";
import { fmt, splitNotes, tr, type Locale } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
import { EthiopiaMap } from "./ethiopia-map";
import { Arrow } from "./icons";
import { Img } from "./img";
import { Altitude, harvestWindow, Meter, Rich } from "./parts";
import { RegionTrack } from "./region-track";

// Home page "regions" section: each region is a full-bleed photo chapter with
// its facts set over a dark scrim. One markup, three layouts (site.css, `.rx`):
// - pinned (≥ 900 px wide, tall enough, motion allowed): the section stays on
//   screen and vertical scrolling slides the chapters sideways (region-track.tsx);
// - phones (< 900 px): a native swipe carousel with scroll-snap, a counter and
//   a progress line; the page itself never scrolls sideways;
// - wide screens with reduced motion or a short window: chapters stacked.

const pad = (n: number) => String(n).padStart(2, "0");

export function RegionExplorer({
  origins,
  lotsByOrigin,
  locale,
  t,
}: {
  origins: Origin[];
  lotsByOrigin: Map<string, string[]>;
  locale: Locale;
  t: Dictionary;
}) {
  const h = t.home;
  const o_ = t.origins;
  const mapRegions = origins.map((o) => ({ name: tr(o.name, locale), lat: o.lat, lng: o.lng }));
  const total = pad(origins.length);

  const intro = (
    <>
      <div className="section-rule reveal">
        <p className="eyebrow">{h.originsLabel}</p>
        <span className="num ms-auto font-display text-sm text-ink-mute italic">04</span>
      </div>
      <h2 className="reveal mt-8 font-display text-display-md text-balance">
        <Rich text={h.originsTitle} />
      </h2>
      <p className="reveal mt-5 max-w-md leading-relaxed text-ink-soft">{h.originsBody}</p>
    </>
  );

  return (
    <RegionTrack className="rx bg-paper">
      <div className="rx-frame">
        {/* Heading above the carousel / stack (hidden while pinned, where it is the first panel). */}
        <div className="rx-head wrap">{intro}</div>

        <div className="rx-viewport" role="region" aria-label={h.originsLabel}>
          <ol className="rx-track">
            <li className="rx-intro-panel">
              {intro}
              <p className="rx-hint mt-10 items-center gap-3 text-xs font-semibold tracking-[0.14em] text-forest uppercase">
                {h.scrollCue} <Arrow />
              </p>
            </li>

            {origins.map((o, i) => {
              const lots = lotsByOrigin.get(o.id) ?? [];
              const n = lots.length;
              const name = tr(o.name, locale);
              const notes = splitNotes(o.profile, locale);
              const samples = `${href(locale, "/contact")}?type=sample${n ? `&lot=${encodeURIComponent(lots.join(","))}` : ""}`;
              const facts: [string, React.ReactNode][] = [
                [t.common.altitude, <Altitude key="a" min={o.altitudeMin} max={o.altitudeMax} unit={t.common.masl} />],
                [o_.harvestWindow, harvestWindow(o.harvestMonths, t.months)],
                [o_.processes, o.processes.map((p) => t.process[p as keyof typeof t.process] ?? p).join(", ") || "—"],
                [o_.grades, <span key="g" className="num">{o.grades ?? "—"}</span>],
              ];
              return (
                <li key={o.id} className="rx-panel" data-panel={i + 1}>
                  <div className="rx-photo" aria-hidden>
                    {o.image && (
                      <Img
                        src={o.image}
                        fill
                        loading={i === 0 ? "eager" : "lazy"}
                        sizes="(min-width: 900px) 86vw, 90vw"
                        className="rx-photo-img object-cover"
                      />
                    )}
                  </div>
                  <div className="rx-scrim" aria-hidden />
                  <div className="rx-map" aria-hidden>
                    <EthiopiaMap regions={mapRegions} active={i} dot={7} labelSize={30} tone="dark" className="w-full" />
                  </div>

                  <div className="rx-text" data-tone="dark">
                    <p className="num text-xs tracking-[0.14em] text-paper/75">
                      <bdi dir="ltr">
                        {pad(i + 1)} / {total}
                      </bdi>
                    </p>
                    <h3 className="rx-name mt-2 font-display">{name}</h3>
                    <p className="mt-3 text-[0.7rem] font-semibold tracking-[0.16em] text-paper/80 uppercase">{tr(o.zone, locale) || name}</p>
                    {notes.length > 0 && <p className="rx-notes mt-3 font-display leading-snug text-paper/90 italic">{notes.join(" · ")}</p>}

                    <dl className="rx-facts">
                      {facts.map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                      <div className="rx-meters">
                        <dt>{o_.acidity}</dt>
                        <dd>
                          <Meter value={o.acidity} label={o_.acidity} />
                        </dd>
                        <dt>{o_.body}</dt>
                        <dd>
                          <Meter value={o.body} label={o_.body} />
                        </dd>
                      </div>
                    </dl>

                    <div className="rx-links">
                      <Link href={href(locale, `/origins/${o.slug}`)} className="group inline-flex min-h-11 items-center gap-2 font-semibold whitespace-nowrap text-paper">
                        <span className="link-static">{n ? fmt(o_.lotsOnOffer, { n }) : name}</span>
                        <Arrow />
                      </Link>
                      <Link href={samples} className="inline-flex min-h-11 items-center text-sm text-paper/80 underline decoration-paper/30 underline-offset-4 hover:text-paper">
                        {fmt(o_.samplesFrom, { origin: name })}
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Phones: counter and progress under the carousel. */}
        <div className="rx-mob wrap" aria-hidden>
          <span className="num text-sm font-semibold text-forest" data-rx-mcount dir="ltr">
            01 / {total}
          </span>
          <span className="rx-mbar">
            <i />
          </span>
        </div>

        {/* Progress rail (pinned layout only). */}
        <div className="rx-rail wrap">
          <div className="flex items-center gap-6 border-t border-line pt-3">
            <span className="num shrink-0 text-sm font-semibold text-forest" data-rx-count dir="ltr" aria-hidden>
              {pad(0)} / {total}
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
