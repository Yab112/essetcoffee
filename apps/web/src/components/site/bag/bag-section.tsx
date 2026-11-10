import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
import { Arrow } from "../icons";
import { Rich } from "../parts";
import { BagStage } from "./bag-stage";

// Home: "What's in the bag". The server renders the full text and the static
// stills (the no-JS / reduced-motion / no-WebGL version); bag-stage.tsx turns
// it into the pinned 3D sequence when it can. Styles: site.css (`.bx`).

const pad = (n: number) => String(n).padStart(2, "0");

/** Keep short ranges such as "(G1–G5)" or "20'" units on one line. */
function NoBreak({ text }: { text: string }) {
  const parts = text.split(/(\([^()\s]*[–-][^()\s]*\)|\S+–\S+)/);
  return parts.map((p, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{p}</span> : p));
}

/** Which 3D anchor each callout hangs from, per step (see bag-scene.ts). */
const ANCHORS = {
  green: [["bag", "trace"], ["liner"], ["process", "grade"], ["ship"]],
  roasted: [["made"], ["same"], ["shops"], ["proud"]],
} as const;

type Kind = keyof typeof ANCHORS;

export function BagSection({
  t,
  locale,
  index,
  labelFront,
  labelBack,
}: {
  t: Dictionary;
  locale: Locale;
  index: number;
  labelFront?: string;
  labelBack?: string;
}) {
  const b = t.bag;
  const kinds: { kind: Kind; tab: string; copy: (typeof b)["green"]; cta: string }[] = [
    { kind: "green", tab: b.tabGreen, copy: b.green, cta: href(locale, "/contact?type=sample") },
    { kind: "roasted", tab: b.tabRoasted, copy: b.roasted, cta: href(locale, "/contact") },
  ];
  const head = (
    <>
      <div className="section-rule">
        <p className="eyebrow text-forest-100/80">{b.label}</p>
        <span className="num ms-auto font-display text-sm text-forest-100/60 italic">{pad(index)}</span>
      </div>
      <h2 id="bag-title" className="mt-6 font-display text-display-md text-balance">
        <Rich text={b.title} />
      </h2>
      <p className="mt-4 max-w-md leading-relaxed text-forest-100/80">{b.body}</p>
    </>
  );

  return (
    <BagStage className="bx" labelFront={labelFront} labelBack={labelBack}>
      <div className="bx-head wrap">{head}</div>

      <div className="bx-frame">
        <div className="bx-side">
          <div className="bx-side-head">{head}</div>

          <div role="tablist" aria-label={b.tabsLabel} className="bx-tabs">
            {kinds.map(({ kind, tab }, i) => (
              <button
                key={kind}
                type="button"
                role="tab"
                id={`bx-tab-${kind}`}
                aria-controls={`bx-panel-${kind}`}
                aria-selected={i === 0}
                tabIndex={i === 0 ? 0 : -1}
                data-kind={kind}
                className="bx-tab"
              >
                {tab}
              </button>
            ))}
          </div>

          {kinds.map(({ kind, copy, cta }, k) => (
            <div key={kind} role="tabpanel" id={`bx-panel-${kind}`} aria-labelledby={`bx-tab-${kind}`} data-kind={kind} hidden={k > 0} className="bx-panel">
              <ol className="bx-steps" aria-label={b.stepsLabel}>
                {copy.steps.map((st, i) => (
                  <li key={st.title} className="bx-step" data-on={i === 0 ? "" : undefined}>
                    <figure className="bx-still">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small pre-rendered stills, already sized */}
                      <img src={`/3d/stills/${kind}-${i + 1}.webp`} alt="" width={960} height={720} loading="lazy" decoding="async" />
                    </figure>
                    <p className="bx-step-n num" dir="ltr">
                      {pad(i + 1)} / {pad(copy.steps.length)}
                    </p>
                    <h3 className="bx-step-title font-display">{st.title}</h3>
                    <p className="bx-step-body">{st.body}</p>
                    <ul className="bx-facts">
                      {st.facts.map((f, j) => (
                        <li key={f} data-anchor={ANCHORS[kind][i]?.[j]} data-order={j}>
                          <NoBreak text={f} />
                        </li>
                      ))}
                    </ul>
                    {i === copy.steps.length - 1 && (
                      <Link href={cta} className="btn btn-light bx-cta">
                        {copy.cta} <Arrow />
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        <div className="bx-stage">
          {kinds.map(({ kind }) => (
            // eslint-disable-next-line @next/next/no-img-element -- poster while the 3D scene loads
            <img key={kind} className="bx-poster" data-kind={kind} src={`/3d/stills/${kind}-1.webp`} alt="" width={960} height={720} loading="lazy" decoding="async" />
          ))}
          <canvas className="bx-canvas" aria-hidden />
          <div className="bx-overlay" aria-hidden />
          <p className="bx-hint" aria-hidden>
            {b.hint}
          </p>
        </div>

        <div className="bx-rail wrap" aria-hidden>
          <div className="flex items-center gap-6 border-t border-white/15 pt-3">
            <span className="num shrink-0 text-sm font-semibold text-sun" data-bx-count dir="ltr">
              01 / 04
            </span>
            {kinds.map(({ kind, copy }) => (
              <ol key={kind} data-kind={kind} className="bx-ticks">
                {copy.steps.map((st, i) => (
                  <li key={st.title}>
                    <button type="button" data-tick={i + 1} className="bx-tick" tabIndex={-1}>
                      {st.title}
                    </button>
                  </li>
                ))}
              </ol>
            ))}
          </div>
          <span className="bx-bar">
            <i />
          </span>
        </div>
      </div>
    </BagStage>
  );
}
