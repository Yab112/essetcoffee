import Link from "next/link";
import { PHOTOS } from "@eset/shared/photos";
import { HeroStage, type HeroIntro, type HeroSlide } from "./hero-stage";
import { Arrow } from "./icons";
import { Img } from "./img";
import { Rich } from "./parts";

// Home hero, "cinematic forest": full-screen documentary media, the headline
// low on the content column, one primary action, and a thin fact rail along
// the bottom edge. A server component; the only client code is hero-stage.tsx
// (slideshow or video, and its pause control). The first photo is the LCP
// image, the still for reduced motion and the video's poster.
// `data-hero` makes the header transparent over it.

// Where to keep the subject when a wide photo is cropped (phones crop the
// sides, wide screens the top and bottom). Unknown photos stay centred.
const FOCUS: Record<string, string> = {
  [PHOTOS.aerialSunrise]: "56% 45%",
  [PHOTOS.aerialRidge]: "55% 50%",
  [PHOTOS.aerialValley]: "60% 50%",
  [PHOTOS.handCherries]: "62% 55%",
  [PHOTOS.dryingBedsAerial]: "50% 50%",
  [PHOTOS.dryingBedsClose]: "45% 60%",
  [PHOTOS.dryingBedsBlue]: "50% 60%",
  [PHOTOS.cherriesBranch]: "35% 50%",
  [PHOTOS.cherriesSunlit]: "55% 50%",
};

export function HomeHero({
  image,
  slides = [],
  video,
  videoPortrait,
  intro,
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
  slidesPauseLabel,
  slidesPlayLabel,
}: {
  image: string;
  /** Photos after the first, for the slideshow. */
  slides?: string[];
  video?: string;
  videoPortrait?: string;
  /** "From space to our farm" intro (scripts/hero), shown before the slideshow. */
  intro?: HeroIntro;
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
  slidesPauseLabel: string;
  slidesPlayLabel: string;
}) {
  const all: HeroSlide[] = [image, ...slides.filter((s) => s !== image)].map((src) => ({ src, pos: FOCUS[src] ?? "50% 50%" }));
  return (
    <section data-hero className="relative isolate flex h-[100svh] min-h-[34rem] flex-col justify-end overflow-hidden bg-forest-950 text-paper">
      <div className="hero-photo absolute inset-0 -z-10">
        <div id="hero-slide-0" className="hero-kb absolute inset-0 overflow-hidden">
          <Img src={image} fill priority sizes="100vw" className="object-cover" style={{ objectPosition: all[0].pos }} />
        </div>
        {/* Slides and video are placed here by hero-stage.tsx, under the scrims. */}
        <div id="hero-media" className="absolute inset-0 isolate" />
        {/* Darken by 30–50 %, more at the foot and on the text side. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.5)_0%,rgb(7_29_23/0.25)_28%,rgb(7_29_23/0.3)_55%,rgb(7_29_23/0.88)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(7_29_23/0.45)_0%,transparent_65%)] rtl:bg-[linear-gradient(270deg,rgb(7_29_23/0.45)_0%,transparent_65%)]" />
      </div>

      {/* Phones: keep the fact rail and its pause control clear of the pinned action bar. */}
      <div className="wrap max-md:pb-[calc(4.3rem+env(safe-area-inset-bottom))]">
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
          <HeroStage
            slides={video ? all.slice(0, 1) : all}
            video={video}
            videoPortrait={videoPortrait}
            intro={video ? undefined : intro}
            mediaId="hero-media"
            firstId="hero-slide-0"
            pauseLabel={video ? pauseLabel : slidesPauseLabel}
            playLabel={video ? playLabel : slidesPlayLabel}
          />
        </div>
      </div>
    </section>
  );
}
