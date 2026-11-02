"use client";

import { useEffect, useRef } from "react";

// Small containers float from Ethiopia along each gold arc of the world map
// (world-routes.tsx) and land on their market with a soft ripple, staggered
// and looping calmly. Starts once the arcs have drawn; one rAF loop,
// transform/opacity only, paths sampled once. Pauses offscreen and in hidden
// tabs; with reduced motion nothing moves (the containers stay hidden).

const DRAW = 2100; // arcs finish drawing (site.css .route, plus their delays)
const CYCLE = 4800; // per route
const STAGGER = 500;
const SAMPLES = 160;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const inOutSine = (p: number) => -(Math.cos(Math.PI * p) - 1) / 2;

export function WorldMotion() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const map = ref.current?.closest<HTMLElement>(".world-map");
    const svgEl = map?.querySelector("svg");
    if (!map || !svgEl || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const svg: SVGSVGElement = svgEl;
    const arcs = [...svg.querySelectorAll<SVGPathElement>("[data-wr-arc]")];
    const boxes = [...svg.querySelectorAll<SVGUseElement>("[data-wr-box]")];
    const ripples = [...svg.querySelectorAll<SVGCircleElement>("[data-wr-ripple]")];
    const viewW = svg.viewBox.baseVal.width || 820;

    // Longer arcs take a little longer: about 3.5 s to the Gulf, 5 s to New York.
    const travel = arcs.map((path) => Math.min(2600, 1600 + path.getTotalLength() * 3));
    const tracks = arcs.map((path) => {
      const len = path.getTotalLength();
      const pts = new Float32Array((SAMPLES + 1) * 2);
      for (let i = 0; i <= SAMPLES; i++) {
        const p = path.getPointAtLength((len * i) / SAMPLES);
        pts[i * 2] = p.x;
        pts[i * 2 + 1] = p.y;
      }
      return pts;
    });
    const pointAt = (pts: Float32Array, u: number): [number, number] => {
      const f = clamp01(u) * SAMPLES;
      const i = Math.min(f | 0, SAMPLES - 1);
      const r = f - i;
      const a = i * 2;
      return [pts[a] + (pts[a + 2] - pts[a]) * r, pts[a + 1] + (pts[a + 3] - pts[a + 1]) * r];
    };

    let wk = 1; // map units per screen pixel
    let t = 0;
    let raf = 0;
    let last = 0;
    let onScreen = false;
    let started = false;

    function render(time: number, prev: number) {
      boxes.forEach((box, i) => {
        const local = time - DRAW - i * STAGGER;
        if (local < 0) {
          box.style.opacity = "0";
          return;
        }
        const TRAVEL = travel[i];
        const c = local % CYCLE;
        const p = clamp01(c / TRAVEL);
        const [x, y] = pointAt(tracks[i], inOutSine(p));
        // Rise out of Ethiopia, settle into the market dot.
        const o = Math.min(clamp01(c / 500), 1 - clamp01((c - TRAVEL + 350) / 450));
        const s = 0.7 + 0.3 * clamp01(c / 500) - 0.35 * clamp01((c - TRAVEL + 350) / 450);
        const bob = Math.sin(time / 520 + i * 1.7) * 1.2;
        box.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(wk * s).toFixed(3)}) translate(0px, ${bob.toFixed(2)}px)`;
        box.style.opacity = o.toFixed(3);
        // Landing: a soft ripple on the market dot.
        const landAt = DRAW + i * STAGGER + Math.floor(local / CYCLE) * CYCLE + TRAVEL - 150;
        if (prev < landAt && time >= landAt) {
          ripples[i]?.animate(
            [
              { transform: "scale(0.6)", opacity: 0.9 },
              { transform: "scale(3)", opacity: 0 },
            ],
            { duration: 1600, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
        }
      });
    }

    const frame = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const prev = t;
      t += dt;
      render(t, prev);
      raf = requestAnimationFrame(frame);
    };
    const play = () => {
      if (raf || !started || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (!w) return;
      wk = (viewW / w) * (w < 640 ? 0.9 : 1.2);
      if (!raf) render(t, t);
    });
    ro.observe(svg);

    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        if (!onScreen) return pause();
        if (!started && e.intersectionRatio >= 0.3) started = true;
        play();
      },
      { threshold: [0, 0.3] },
    );
    io.observe(map);

    const onVisibility = () => (document.hidden ? pause() : play());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      pause();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      boxes.forEach((b) => (b.style.opacity = "0"));
    };
  }, []);

  return <span ref={ref} hidden />;
}
