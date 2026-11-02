"use client";

import { useEffect, useRef } from "react";

// Brings the farm-to-port map (route-map.tsx) to life: a jute sack travels
// Bensa → Addis Ababa → Djibouti with a short sun-gold trail, turns into a
// container at the port, and four containers float out along the sea legs to
// their markets while the numbered list beside the map follows along. Then it
// rests and loops.
//
// One rAF loop, transform/opacity only. Paths are sampled once (geometry, no
// layout); the only layout read is the map's width from a ResizeObserver, used
// to keep the icons a constant size on screen. Runs only while the map is on
// screen and the tab is visible; reduced motion keeps the drawing at rest.

const ADDIS_DWELL = [3700, 4500] as const;
const LEG1 = [700, ADDIS_DWELL[0]] as const; // Bensa → Addis Ababa
const LEG2 = [ADDIS_DWELL[1], 8000] as const; // Addis Ababa → Djibouti
const MORPH = [LEG2[1], 8700] as const; // the sack becomes a container
const SEA0 = MORPH[1];
const STAGGER = 600;
const SEA_DUR = 4200;
const LAST_LAND = SEA0 + 3 * STAGGER + SEA_DUR;
const REST = LAST_LAND + 2400;
const FADE = 700;
const CYCLE = REST + FADE + 600;
const TRAIL_LAG = 42; // ms between trail dots
const SAMPLES = 240;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const inOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const inOutSine = (p: number) => -(Math.cos(Math.PI * p) - 1) / 2;
const outCubic = (p: number) => 1 - (1 - p) ** 3;

type Track = { pts: Float32Array; len: number };

function sample(path: SVGPathElement): Track {
  const len = path.getTotalLength();
  const pts = new Float32Array((SAMPLES + 1) * 2);
  for (let i = 0; i <= SAMPLES; i++) {
    const p = path.getPointAtLength((len * i) / SAMPLES);
    pts[i * 2] = p.x;
    pts[i * 2 + 1] = p.y;
  }
  return { pts, len };
}

function pointAt(tr: Track, s: number): [number, number] {
  const f = (clamp01(s / tr.len) * SAMPLES) | 0;
  const i = Math.min(f, SAMPLES - 1);
  const r = clamp01(s / tr.len) * SAMPLES - i;
  const a = i * 2;
  return [tr.pts[a] + (tr.pts[a + 2] - tr.pts[a]) * r, tr.pts[a + 1] + (tr.pts[a + 3] - tr.pts[a + 1]) * r];
}

export function RouteMotion() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current?.closest("section");
    const fig = root?.querySelector<HTMLElement>("[data-rm-figure]");
    const svg = fig?.querySelector<SVGSVGElement>("svg[data-rm]");
    const landPath = svg?.querySelector<SVGPathElement>("[data-land]");
    const sackEl = svg?.querySelector<SVGUseElement>("[data-sack]");
    if (!root || !fig || !svg || !landPath || !sackEl) return;
    const sack: SVGUseElement = sackEl;
    const seaPaths = [...svg.querySelectorAll<SVGPathElement>("[data-sea]")];
    const boxes = [...svg.querySelectorAll<SVGUseElement>("[data-box]")];
    const trail = [...svg.querySelectorAll<SVGCircleElement>("[data-trail] circle")];
    const stops = [...svg.querySelectorAll<SVGCircleElement>("[data-stop]")];
    const markets = [...fig.querySelectorAll<HTMLElement>("[data-market]")];
    const steps = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    const viewW = svg.viewBox.baseVal.width || 620;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");

    // Geometry, once.
    const land = sample(landPath);
    const seas = seaPaths.map(sample);
    const [ax, ay] = (svg.dataset.addis ?? "0 0").split(" ").map(Number);
    let best = Infinity;
    let sAddis = land.len / 2;
    for (let i = 0; i <= SAMPLES; i++) {
      const d = (land.pts[i * 2] - ax) ** 2 + (land.pts[i * 2 + 1] - ay) ** 2;
      if (d < best) {
        best = d;
        sAddis = (land.len * i) / SAMPLES;
      }
    }

    let pk = 0.8; // map units per screen pixel (with a small trim on phones)
    let live = false;
    let t = -1;
    let raf = 0;
    let last = 0;
    let onScreen = false;
    let started = false;
    const shown = { step: -2, landed: -1 };

    const place = (el: SVGElement, x: number, y: number, o: number, bob = 0, rot = 0, scale = 1) => {
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(pk * scale).toFixed(3)}) translate(0px, ${bob.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`;
      el.style.opacity = o.toFixed(3);
    };

    // Distance of the sack along the overland path at time t.
    const sackS = (time: number) => {
      if (time < LEG1[0]) return 0;
      if (time < LEG1[1]) return sAddis * inOutCubic((time - LEG1[0]) / (LEG1[1] - LEG1[0]));
      if (time < LEG2[0]) return sAddis;
      if (time < LEG2[1]) return sAddis + (land.len - sAddis) * inOutCubic((time - LEG2[0]) / (LEG2[1] - LEG2[0]));
      return land.len;
    };
    const restS = (i: number) => seas[i].len - (6 + 14 * pk);

    function render(time: number, prev: number) {
      // Sack: fades in at Bensa, travels, shrinks away into a container at Djibouti.
      const sIn = outCubic(clamp01(time / 500));
      const morph = clamp01((time - MORPH[0]) / (MORPH[1] - MORPH[0]));
      const s = sackS(time);
      const [sx, sy] = pointAt(land, s);
      const moving = time >= LEG1[0] && time < LEG2[1] && !(time >= LEG1[1] && time < LEG2[0]);
      place(sack, sx, sy, time < 0 ? 0 : sIn * (1 - morph), Math.sin(time / 420) * 0.6, 0, 1 - 0.45 * morph);

      // Trail: the sack's own recent positions, so it stretches with speed.
      const legT = time < LEG2[0] ? LEG1 : LEG2;
      const mv = moving ? Math.min(1, (time - legT[0]) / 250, (legT[1] - time) / 450) : 0;
      for (let j = 0; j < trail.length; j++) {
        const lagged = Math.max(legT[0], time - (j + 1) * TRAIL_LAG);
        const [tx, ty] = pointAt(land, sackS(lagged));
        place(trail[j], tx, ty, mv * 0.75 * (1 - j / trail.length));
      }

      // Containers: the first appears where the sack was, then all four float out, staggered.
      const fade = 1 - clamp01((time - REST) / FADE);
      let landed = -1;
      for (let i = 0; i < boxes.length; i++) {
        const start = SEA0 + i * STAGGER;
        const p = clamp01((time - start) / SEA_DUR);
        const along = restS(i) * inOutSine(p);
        const [bx, by] = pointAt(seas[i], along);
        // The others surface from under the first as they pull away from the quay.
        let o = i === 0 ? (time < start ? morph : 1) : time < start ? 0 : outCubic(clamp01(along / (26 * pk)));
        const grow = i === 0 && time < start ? 0.6 + 0.4 * outCubic(morph) : 1;
        o *= fade;
        const phase = time / 1000 * 2.2 + i * 1.3;
        place(boxes[i], bx, by, o, Math.sin(phase) * 1.3, Math.sin(phase * 0.8) * 1.6, grow);
        if (p >= 1 && time < REST + FADE / 2) landed = i;
      }

      // Stops pulse once as the sack reaches them.
      [80, LEG1[1], LEG2[1]].forEach((at, i) => {
        if (prev < at && time >= at) {
          stops[i]?.animate(
            [
              { transform: "scale(1)", opacity: 0.9 },
              { transform: "scale(2.6)", opacity: 0 },
            ],
            { duration: 1500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
        }
      });

      // DOM state only when it changes.
      if (landed !== shown.landed) {
        markets.forEach((m, i) => m.toggleAttribute("data-landed", i <= landed));
        shown.landed = landed;
      }
      const step =
        time < 0 ? -1
        : time < (LEG1[0] + LEG1[1]) / 2 ? 0
        : time < LEG1[1] ? 1
        : time < LEG2[1] ? 2
        : time < SEA0 + SEA_DUR ? 3
        : time < REST + FADE ? 4
        : -1;
      if (step !== shown.step) {
        steps.forEach((el, i) => {
          el.toggleAttribute("data-on", i === step);
          el.toggleAttribute("data-done", i < step);
        });
        shown.step = step;
      }
    }

    // At rest: the containers on their markets, as the server drew them.
    function renderStatic() {
      sack.style.opacity = "0";
      boxes.forEach((b, i) => {
        const [x, y] = pointAt(seas[i], restS(i));
        place(b, x, y, 1);
      });
    }

    const frame = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      let prev = t;
      t += dt;
      if (t >= CYCLE) {
        t -= CYCLE;
        prev = -1;
      }
      render(t, prev);
      raf = requestAnimationFrame(frame);
    };
    const play = () => {
      if (raf || !live || !started || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const goLive = () => {
      live = true;
      fig.setAttribute("data-rm-live", "");
      t = -600; // a breath after the map has faded in
      render(t, t);
      play();
    };
    const goStatic = () => {
      pause();
      live = false;
      fig.removeAttribute("data-rm-live");
      markets.forEach((m) => m.removeAttribute("data-landed"));
      steps.forEach((el) => {
        el.removeAttribute("data-on");
        el.removeAttribute("data-done");
      });
      trail.forEach((c) => (c.style.opacity = "0"));
      renderStatic();
    };

    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (!w) return;
      pk = (viewW / w) * (w < 520 ? 0.8 : 1.1);
      svg.style.setProperty("--pk", pk.toFixed(3));
      if (!live) renderStatic();
      else if (!raf) render(t, t);
    });
    ro.observe(svg);

    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        if (!onScreen) return pause();
        if (!started && e.intersectionRatio >= 0.35) {
          started = true;
          if (!reduce.matches) goLive();
        }
        play();
      },
      { threshold: [0, 0.35] },
    );
    io.observe(fig);

    const onVisibility = () => (document.hidden ? pause() : play());
    const onReduce = () => (reduce.matches ? goStatic() : started && goLive());
    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener("change", onReduce);

    // Clear the stage until the journey starts (reduced motion keeps the rest state).
    if (!reduce.matches) {
      live = true;
      fig.setAttribute("data-rm-live", "");
      render(t, t);
    }

    return () => {
      pause();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener("change", onReduce);
      goStatic();
    };
  }, []);

  return <span ref={ref} hidden />;
}
