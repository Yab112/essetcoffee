import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n";
import { href } from "@eset/core/i18n/paths";
import { Arrow } from "../icons";
import { Rich } from "../parts";
import { BagStage } from "./bag-stage";

// Home: "What's in the bag". The bag is a still photo (the jute export bag,
// or the Eset Coffee pouch); the four steps beside it slide sideways.
// - Wide screens with motion allowed: the section pins and scrolling down
//   moves the steps horizontally (bag-stage.tsx). A card on the bag shows
//   the current step's facts.
// - Phones, reduced motion, no JS: the steps are a swipeable row.
// Styles: site.css (`.bx`).

const pad = (n: number) => String(n).padStart(2, "0");

/** Keep short ranges such as "(G1–G5)" or "20'" units on one line. */
function NoBreak({ text }: { text: string }) {
  const parts = text.split(/(\([^()\s]*[–-][^()\s]*\)|\S+–\S+)/);
  return parts.map((p, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{p}</span> : p));
}

type Kind = "green" | "roasted";

export function BagSection({ t, locale, index }: { t: Dictionary; locale: Locale; index: number }) {
  const b = t.bag;
  const kinds: { kind: Kind; tab: string; copy: (typeof b)["green"]; cta: string; img: string }[] = [
    { kind: "green", tab: b.tabGreen, copy: b.green, cta: href(locale, "/contact?type=sample"), img: "/bag/green.webp" },
    { kind: "roasted", tab: b.tabRoasted, copy: b.roasted, cta: href(locale, "/contact"), img: "/bag/roasted.webp" },
  ];
  const steps = kinds[0].copy.steps.length;

  return (
    <BagStage className="bx" steps={steps}>
      <div className="bx-frame">
        <div className="bx-side">
          <div className="section-rule">
            <p className="eyebrow text-forest-100/80">{b.label}</p>
            <span className="num ms-auto font-display text-sm text-forest-100/60 italic">{pad(index)}</span>
          </div>
          <h2 id="bag-title" className="bx-title font-display text-display-md text-balance">
            <Rich text={b.title} />
          </h2>
          <p className="bx-intro">{b.body}</p>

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
                  <li key={st.title} className="bx-step" data-step={i} data-on={i === 0 ? "" : undefined}>
                    <p className="bx-step-n num" dir="ltr">
                      {pad(i + 1)} / {pad(copy.steps.length)}
                    </p>
                    <h3 className="bx-step-title font-display">{st.title}</h3>
                    <p className="bx-step-body">{st.body}</p>
                    <ul className="bx-facts">
                      {st.facts.map((f) => (
                        <li key={f}>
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

        <div className="bx-stage" aria-hidden>
          {kinds.map(({ kind, img }) => (
            // eslint-disable-next-line @next/next/no-img-element -- one pre-rendered photo per bag, already sized
            <img key={kind} className="bx-bag" data-kind={kind} src={img} alt="" width={960} height={720} loading="lazy" decoding="async" />
          ))}
          {/* The current step's facts, on the bag (wide screens). */}
          {kinds.map(({ kind, copy }) =>
            copy.steps.map((st, i) => (
              <div key={`${kind}-${i}`} className="bx-card" data-kind={kind} data-step={i} data-on={i === 0 ? "" : undefined}>
                <ul>
                  {st.facts.map((f) => (
                    <li key={f}>
                      <NoBreak text={f} />
                    </li>
                  ))}
                </ul>
              </div>
            )),
          )}
        </div>

        <div className="bx-rail" aria-hidden>
          <span className="num bx-count" data-bx-count dir="ltr">
            01 / {pad(steps)}
          </span>
          {kinds.map(({ kind, copy }) => (
            <ol key={kind} data-kind={kind} className="bx-ticks">
              {copy.steps.map((st, i) => (
                <li key={st.title}>
                  <button type="button" data-tick={i} className="bx-tick" tabIndex={-1} data-on={i === 0 ? "" : undefined}>
                    {st.title}
                  </button>
                </li>
              ))}
            </ol>
          ))}
          <span className="bx-bar">
            <i />
          </span>
        </div>
      </div>
    </BagStage>
  );
}
