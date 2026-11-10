"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import imageLoader from "@/lib/image-loader";

// The home hero's only client island. It sits in the fact rail (so its
// pause/play control is server-rendered in place: no layout shift) and puts
// the moving media into the hero's background (#hero-media) through a portal.
//
// - Video mode (an admin hero video is set): the video plays over the poster.
// - Slideshow mode: the first photo is the server-rendered LCP image; the other
//   photos load after the page is idle and only join once decoded, so there is
//   never a blank frame. Each slide has its own slow camera move (transform
//   only) and they cross-fade. The segmented indicator is the pause button
//   (WCAG 2.2.2).
// - Intro (slideshow mode, optional): once per browser session, a 12 s
//   satellite zoom from the whole Earth to the farm plays over the first
//   photo, ends on the farm's aerial photo and hands over to the slideshow.
// Nothing moves with reduced motion; no extra bytes with Save-Data or 2G/3G.

type Conn = { saveData?: boolean; effectiveType?: string };
export type HeroSlide = { src: string; pos: string };
export type HeroIntro = {
  landscape: { webm: string; mp4: string };
  portrait: { webm: string; mp4: string };
  /** Place names, each shown from `at` seconds into the video. */
  places: { at: number; text: string }[];
  skipLabel: string;
  credit: string;
  /** The slide the video ends on (framed at scale(1.15), centred), if it is in the slideshow. */
  endsOn?: string;
};

const HOLD = 7000; // ms each slide leads
const FADE = 1200; // ms cross-fade
const MOVE = HOLD + FADE + 400; // the camera keeps moving through the fade out
const WIDTHS = [640, 960, 1280, 1920, 2560];
const SEEN = "eset.introSeen";

// Camera moves, transform only. Slide 0 starts with the CSS "hero-kb" move
// (same as MOTIONS[0]) before this script runs.
const MOTIONS: Keyframe[][] = [
  [{ transform: "scale(1.02)" }, { transform: "scale(1.12)" }],
  [{ transform: "scale(1.14)" }, { transform: "scale(1.03)" }],
  [{ transform: "scale(1.1) translateX(2.5%)" }, { transform: "scale(1.1) translateX(-2.5%)" }],
  [{ transform: "scale(1.04) translateY(1.5%)" }, { transform: "scale(1.12) translateY(-1.5%)" }],
  [{ transform: "scale(1.1) translateX(-2.5%)" }, { transform: "scale(1.1) translateX(2.5%)" }],
];
// After the intro: carry on from the video's last frame.
const HANDOFF: Keyframe[] = [{ transform: "scale(1.15)" }, { transform: "scale(1.24)" }];

const lowData = () => {
  const conn = (navigator as Navigator & { connection?: Conn }).connection;
  return !!conn?.saveData || /(^|-)(2g|3g)$/.test(conn?.effectiveType ?? "");
};
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const session = {
  get: () => {
    try {
      return sessionStorage.getItem(SEEN) === "1";
    } catch {
      return false;
    }
  },
  set: () => {
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {}
  },
};

/** Run after the load event, when the browser is idle. Returns a cancel function. */
function whenIdle(cb: () => void, timeout = 2500) {
  let cancel = () => {};
  const go = () => {
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(cb, { timeout });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = setTimeout(cb, 1200);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => {
    window.removeEventListener("load", go);
    cancel();
  };
}

export function HeroStage({
  slides,
  video,
  videoPortrait,
  intro,
  mediaId,
  firstId,
  pauseLabel,
  playLabel,
}: {
  /** All slides; the first is already in the page (element #firstId). */
  slides: HeroSlide[];
  video?: string;
  videoPortrait?: string;
  intro?: HeroIntro;
  /** id of the hero's background layer, where the media is placed. */
  mediaId: string;
  /** id of the wrapper around the server-rendered first photo. */
  firstId: string;
  pauseLabel: string;
  playLabel: string;
}) {
  const mode = video ? "video" : slides.length > 1 || intro ? "slides" : null;
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const [loadSlides, setLoadSlides] = useState(false);
  const [started, setStarted] = useState(false); // slideshow running
  const [videoUrl, setVideoUrl] = useState("");
  const [videoShown, setVideoShown] = useState(false);
  const [introFile, setIntroFile] = useState<{ webm: string; mp4: string } | null>(null);
  const [introState, setIntroState] = useState<"off" | "loading" | "playing" | "leaving">("off");
  const [place, setPlace] = useState("");
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [off, setOff] = useState(false); // nothing will move: hide the control

  const videoRef = useRef<HTMLVideoElement>(null);
  const introRef = useRef<HTMLVideoElement>(null);
  const slideEls = useRef<(HTMLElement | null)[]>([]);
  const ready = useRef<boolean[]>(slides.map((_, i) => i === 0));
  const bars = useRef<(HTMLElement | null)[]>([]);
  const userPaused = useRef(false);
  const hiddenPaused = useRef(false);
  const run = useRef<{ progress?: Animation; moves: Map<number, Animation>; current: number; z: number; wait?: number }>({ moves: new Map(), current: 0, z: 1 });

  // Decide what runs, once the page is idle.
  useEffect(() => {
    if (!mode || reducedMotion()) return; // CSS hides the control with reduced motion
    return whenIdle(() => {
      if (lowData()) return setOff(mode === "video" || slides.length < 2);
      setLayer(document.getElementById(mediaId));
      if (mode === "video") {
        const portrait = videoPortrait && matchMedia("(max-width: 767px) and (orientation: portrait)").matches;
        setVideoUrl((portrait ? videoPortrait : video) ?? "");
        return;
      }
      setLoadSlides(true);
      if (intro && !session.get()) {
        setIntroFile(matchMedia("(orientation: portrait)").matches ? intro.portrait : intro.landscape);
        setIntroState("loading");
      } else setStarted(slides.length > 1);
    });
  }, [mode, mediaId, video, videoPortrait, intro, slides.length]);

  // ---------- Slideshow ----------
  const allPaused = () => userPaused.current || hiddenPaused.current;

  const startMove = (i: number, frames = MOTIONS[i % MOTIONS.length]) => {
    const el = slideEls.current[i];
    const img = el?.querySelector("img");
    if (!img) return;
    if (i === 0) el!.dataset.js = ""; // hand the first photo's CSS move over to script
    run.current.moves.get(i)?.cancel();
    const a = img.animate(frames, { duration: MOVE, easing: "linear", fill: "both" });
    if (allPaused()) a.pause();
    run.current.moves.set(i, a);
  };

  const startProgress = (i: number) => {
    run.current.progress?.cancel();
    bars.current.forEach((b, j) => b && (b.style.transform = `scaleX(${j < i ? 1 : 0})`));
    const bar = bars.current[i];
    if (!bar || slides.length < 2) return;
    const a = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: HOLD, easing: "linear", fill: "forwards" });
    if (allPaused()) a.pause();
    a.onfinish = () => advance();
    run.current.progress = a;
  };

  /** Bring slide `next` in; `cut` swaps without a fade (it is hidden under the intro). */
  const show = (next: number, cut = false, frames?: Keyframe[]) => {
    const r = run.current;
    const prev = r.current;
    const els = slideEls.current;
    if (next === prev) return;
    r.current = next;
    setActive(next);
    startMove(next, frames);
    const fade = cut ? "none" : `opacity ${FADE}ms ease-in-out`;
    if (next === 0) {
      // The first photo is always underneath: fade the one on top away.
      const top = els[prev];
      if (top) {
        top.style.transition = fade;
        top.style.opacity = "0";
      }
    } else {
      const el = els[next]!;
      el.style.transition = "none";
      el.style.opacity = "0";
      el.style.zIndex = String(++r.z);
      void el.offsetWidth;
      el.style.transition = fade;
      el.style.opacity = "1";
      window.setTimeout(
        () => {
          if (r.current !== next) return;
          els.forEach((o, j) => {
            if (o && j !== 0 && j !== next) {
              o.style.transition = "none";
              o.style.opacity = "0";
            }
          });
          r.moves.get(prev)?.cancel();
          r.moves.delete(prev);
        },
        cut ? 0 : FADE + 50,
      );
    }
    startProgress(next);
  };

  // Next slide that has finished decoding; wait (holding the current one) if none.
  const advance = () => {
    const r = run.current;
    window.clearTimeout(r.wait);
    for (let step = 1; step <= slides.length; step++) {
      const k = (r.current + step) % slides.length;
      if (ready.current[k]) {
        if (k !== r.current) show(k);
        return;
      }
    }
    r.wait = window.setTimeout(advance, 400);
  };

  const setAll = (stop: boolean) => {
    const r = run.current;
    const anims = [r.progress, ...r.moves.values()].filter(Boolean) as Animation[];
    anims.forEach((a) => (stop ? a.pause() : a.playState === "paused" && a.play()));
    if (slideEls.current[0] && r.current === 0 && !r.moves.has(0)) slideEls.current[0].style.setProperty("--kb-state", stop ? "paused" : "running");
    const iv = introRef.current;
    if (iv) {
      if (stop) iv.pause();
      else if (iv.dataset.go) iv.play().catch(() => {});
    }
  };

  // Pause everything while the hero is off screen or the tab is hidden.
  useEffect(() => {
    if (!loadSlides) return;
    slideEls.current[0] = document.getElementById(firstId);
    let onScreen = true;
    const sync = () => {
      hiddenPaused.current = !onScreen || document.hidden;
      setAll(allPaused());
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    if (slideEls.current[0]) io.observe(slideEls.current[0]);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [loadSlides, firstId]);

  useEffect(() => {
    if (!started) return;
    const r = run.current;
    startProgress(r.current);
    return () => {
      window.clearTimeout(r.wait);
      r.progress?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- starts once
  }, [started]);

  // ---------- Intro ----------
  /** End the intro: put the matching slide under it, fade the video away, start the slideshow. */
  const finishIntro = (skipped: boolean) => {
    if (introState === "off" || introState === "leaving") return;
    session.set();
    const v = introRef.current;
    if (v) delete v.dataset.go;
    if (!skipped && intro?.endsOn) {
      const k = slides.findIndex((s) => s.src === intro.endsOn);
      if (k > 0 && ready.current[k]) show(k, true, HANDOFF);
    }
    setIntroState("leaving");
    setPlace("");
    window.setTimeout(() => {
      setIntroState("off");
      setIntroFile(null);
      setStarted(slides.length > 1);
    }, FADE);
  };

  useEffect(() => {
    const v = introRef.current;
    if (!introFile || !v) return;
    // Give up quietly if it cannot start soon: the slideshow goes on.
    const giveUp = window.setTimeout(() => {
      if (v.dataset.go === undefined) {
        setIntroState("off");
        setIntroFile(null);
        setStarted(slides.length > 1);
      }
    }, 6000);
    const go = () => {
      if (v.dataset.go !== undefined) return;
      v.dataset.go = "";
      window.clearTimeout(giveUp);
      if (!allPaused()) v.play().catch(() => finishIntro(true));
    };
    v.addEventListener("canplaythrough", go, { once: true });
    if (v.readyState >= 4) go();
    return () => {
      window.clearTimeout(giveUp);
      v.removeEventListener("canplaythrough", go);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per file
  }, [introFile]);

  const onIntroTime = () => {
    const v = introRef.current;
    if (!v || !intro) return;
    let p = "";
    for (const s of intro.places) if (v.currentTime >= s.at) p = s.text;
    if (p !== place) setPlace(p);
  };

  // ---------- Video ----------
  useEffect(() => {
    const v = videoRef.current;
    if (!videoUrl || !v) return;
    let onScreen = true;
    const sync = () => {
      if (onScreen && !document.hidden && !userPaused.current) v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [videoUrl]);

  const toggle = () => {
    const next = !userPaused.current;
    userPaused.current = next;
    setPaused(next);
    if (mode === "video") {
      const v = videoRef.current;
      if (next) v?.pause();
      else v?.play().catch(() => {});
    } else setAll(allPaused());
  };

  if (!mode) return null;
  const label = paused ? playLabel : pauseLabel;
  const icon = (
    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="currentColor" aria-hidden>
      {paused ? <path d="M8 5.5v13l10.5-6.5L8 5.5Z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
    </svg>
  );
  const introOn = introState === "playing" || introState === "loading";

  return (
    <span className="flex shrink-0 items-center">
      {/* Phones: the place name sits at the top of the hero, clear of the buttons. */}
      {intro && introFile && (
        <span
          aria-hidden
          className="hero-intro-ui absolute end-[var(--gutter)] top-[calc(var(--header-h)+1.25rem)] font-display text-xl leading-7 text-paper md:hidden"
          data-on={introOn && videoShown ? "" : undefined}
        >
          {place && (
            <span key={place} className="hero-place inline-block">
              {place}
            </span>
          )}
        </span>
      )}
      <span className="relative flex shrink-0 items-center">
      {mode === "video" ? (
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          hidden={off}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/40 transition-colors hover:border-paper hover:bg-white/10 motion-reduce:hidden"
        >
          {icon}
        </button>
      ) : (
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          hidden={off || slides.length < 2}
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-full px-2 text-paper/80 transition-colors hover:text-paper motion-reduce:hidden"
        >
          {icon}
          <span aria-hidden className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <span key={s.src + i} className="relative block h-0.5 w-5 overflow-hidden bg-white/30 md:w-7" data-on={i === active || undefined}>
                <span
                  ref={(el) => {
                    bars.current[i] = el;
                  }}
                  className="absolute inset-0 origin-left bg-paper rtl:origin-right"
                  style={{ transform: "scaleX(0)" }}
                />
              </span>
            ))}
          </span>
        </button>
      )}

      {/* Intro caption: where we are, a way out, and the imagery credit. */}
      {intro && introFile && (
        <span className="hero-intro-ui absolute end-0 bottom-full mb-4 flex w-[min(22rem,80vw)] flex-col items-end gap-2 text-end md:mb-7" data-on={introOn && videoShown ? "" : undefined}>
          <span aria-live="polite" className="hidden min-h-8 self-stretch font-display text-2xl leading-8 text-paper md:block">
            {place && (
              <span key={place} className="hero-place inline-block">
                {place}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => finishIntro(true)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white/40 px-4 text-xs font-semibold tracking-[0.12em] text-paper uppercase transition-colors hover:border-paper hover:bg-white/10"
          >
            {intro.skipLabel}
            <svg viewBox="0 0 24 24" className="size-3.5 rtl:-scale-x-100" fill="currentColor" aria-hidden>
              <path d="M5 5.5v13l9-6.5-9-6.5Zm10 0h3v13h-3z" />
            </svg>
          </button>
          <span className="text-[10px] leading-snug text-paper/60">{intro.credit}</span>
        </span>
      )}

      {layer &&
        createPortal(
          mode === "video" ? (
            videoUrl && (
              <video
                ref={videoRef}
                src={videoUrl}
                muted
                loop
                playsInline
                autoPlay
                preload="none"
                aria-hidden
                onPlaying={() => setVideoShown(true)}
                className="hero-video absolute inset-0 size-full object-cover object-[50%_60%]"
                data-shown={videoShown || undefined}
              />
            )
          ) : (
            <>
              {loadSlides &&
                slides.slice(1).map((s, j) => {
                  const i = j + 1;
                  const local = s.src.startsWith("/") && !s.src.startsWith("//");
                  return (
                    <div
                      key={s.src + i}
                      ref={(el) => {
                        slideEls.current[i] = el;
                      }}
                      className="absolute inset-0 overflow-hidden"
                      style={{ opacity: 0 }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- preloaded after idle, decoded before it is shown */}
                      <img
                        src={local ? s.src : imageLoader({ src: s.src, width: 1920 })}
                        srcSet={local ? undefined : WIDTHS.map((w) => `${imageLoader({ src: s.src, width: w })} ${w}w`).join(", ")}
                        sizes="100vw"
                        alt=""
                        decoding="async"
                        fetchPriority="low"
                        ref={(img) => {
                          if (!img || img.dataset.seen) return;
                          img.dataset.seen = "1";
                          const done = () => (ready.current[i] = true);
                          (img.complete ? img.decode() : new Promise((res) => img.addEventListener("load", res, { once: true })).then(() => img.decode())).then(done, () => {});
                        }}
                        className="absolute inset-0 size-full object-cover will-change-transform"
                        style={{ objectPosition: s.pos }}
                      />
                      {/* Later photos are often brighter than the first: a touch more shade for the text. */}
                      <div className="absolute inset-0 bg-forest-950/25" />
                    </div>
                  );
                })}
              {introFile && (
                <video
                  ref={introRef}
                  muted
                  playsInline
                  preload="auto"
                  aria-hidden
                  onPlaying={() => {
                    setVideoShown(true);
                    setIntroState((s) => (s === "loading" ? "playing" : s));
                  }}
                  onTimeUpdate={onIntroTime}
                  onEnded={() => finishIntro(false)}
                  className="hero-video absolute inset-0 z-[999] size-full object-cover"
                  data-shown={(videoShown && introState !== "leaving") || undefined}
                >
                  <source src={introFile.webm} type="video/webm; codecs=vp9" />
                  <source src={introFile.mp4} type="video/mp4" />
                </video>
              )}
            </>
          ),
          layer,
        )}
      </span>
    </span>
  );
}
