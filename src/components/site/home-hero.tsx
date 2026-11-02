import Link from "next/link";
import { HeroVideo } from "./hero-video";
import { Arrow } from "./icons";
import { Img } from "./img";
import { Rich } from "./parts";

// Home hero, "cinematic forest": full-screen documentary media, the headline
// low on the content column, one primary action, and a thin fact rail along
// the bottom edge. A server component; the only client code is the optional
// video (hero-video.tsx). The photo is the LCP image and the video's poster.
// `data-hero` makes the header transparent over it.

export function HomeHero({
  image,
  video,
  videoPortrait,
  eyebrow,
  title,
  line,
  primary,
  secondary,
  facts,
  scrollLabel,
  scrollTo,
  pauseLabel,
  playLabel,
}: {
  image: string;
  video?: string;
  videoPortrait?: string;
  eyebrow: string;
  title: string;
  line: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  facts: string[];
  scrollLabel: string;
  /** id of the section after the hero, for the scroll cue. */
  scrollTo: string;
  pauseLabel: string;
  playLabel: string;
}) {
  return (
    <section data-hero className="relative isolate flex h-[100svh] min-h-[34rem] flex-col justify-end overflow-hidden bg-forest-950 text-paper">
      <div className="hero-photo hero-kb absolute inset-0 -z-10">
        <Img src={image} fill priority sizes="100vw" className="object-cover object-[50%_45%]" />
        {video && <HeroVideo src={video} portraitSrc={videoPortrait} controlSlot="hero-video-control" pauseLabel={pauseLabel} playLabel={playLabel} />}
        {/* Darken by 30–50 %, more at the foot and on the text side. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.5)_0%,rgb(7_29_23/0.25)_28%,rgb(7_29_23/0.3)_55%,rgb(7_29_23/0.88)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(7_29_23/0.45)_0%,transparent_65%)] rtl:bg-[linear-gradient(270deg,rgb(7_29_23/0.45)_0%,transparent_65%)]" />
      </div>

      <div className="wrap">
        <div className="hero-in max-w-[66rem]">
          <p className="eyebrow text-paper/80!">{eyebrow}</p>
          <h1 className="hero-title mt-5 font-display text-[clamp(2.15rem,0.9rem+4.5vw,6rem)] leading-[1.02] md:mt-6">
            <Rich text={title} />
          </h1>
          <p className="mt-5 max-w-2xl text-[1.02rem] leading-relaxed text-paper/85 md:mt-7 md:text-lead">{line}</p>
          <div className="mt-7 flex flex-col gap-x-8 gap-y-4 sm:flex-row sm:items-center md:mt-9">
            <Link href={primary.href} className="btn btn-light w-full justify-center sm:w-auto">
              {primary.label} <Arrow />
            </Link>
            <Link href={secondary.href} className="group inline-flex min-h-11 items-center gap-2 self-start text-[0.95rem] font-semibold sm:self-auto">
              <span className="link-static">{secondary.label}</span>
              <Arrow />
            </Link>
          </div>
        </div>

        {/* Fact rail along the bottom edge. */}
        <div className="mt-10 flex items-center gap-4 border-t border-white/20 py-3 md:mt-14 md:py-4">
          <ul className="hero-rail flex min-w-0 flex-1 items-center gap-x-5 overflow-x-auto text-[0.8rem] whitespace-nowrap text-paper/80 md:text-sm">
            {facts.map((f, i) => (
              <li key={f} className="flex items-center gap-5">
                {i > 0 && (
                  <span aria-hidden className="text-sun">
                    ·
                  </span>
                )}
                {f}
              </li>
            ))}
          </ul>
          <a href={`#${scrollTo}`} className="hero-cue hidden min-h-11 items-center gap-3 text-xs font-semibold tracking-[0.14em] text-paper/80 uppercase hover:text-paper sm:flex">
            {scrollLabel}
            <span aria-hidden className="hero-cue-line" />
          </a>
          <span id="hero-video-control" className="contents" />
        </div>
      </div>
    </section>
  );
}
