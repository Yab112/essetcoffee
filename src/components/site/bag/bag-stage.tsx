"use client";

import { useEffect, useRef } from "react";
import type { BagKind, BagScene } from "./bag-scene";

// "What's in the bag": the controller around the server-rendered section.
// - Decides the mode on mount: "3d" (WebGL, motion allowed, no Save-Data) or
//   the static stills that the server renders by default.
// - In 3D the section pins like the regions track (CSS sticky; scroll is only
//   read, never intercepted) and the scroll position drives a continuous state
//   0..3 through the four steps. `three` and the scene arrive by dynamic import
//   only when the section is ~600 px from the viewport.
// - Renders only while the section is on screen and the tab is visible.
// - Callouts are HTML over the canvas, placed each frame from projected anchors.

const STEPS = 4;
const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const SVG = "http://www.w3.org/2000/svg";

export function BagStage({
  className,
  labelFront,
  labelBack,
  children,
}: {
  className?: string;
  labelFront?: string;
  labelBack?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const frame = el?.querySelector<HTMLElement>(".bx-frame");
    const stage = el?.querySelector<HTMLElement>(".bx-stage");
    const canvas = el?.querySelector<HTMLCanvasElement>(".bx-canvas");
    const overlay = el?.querySelector<HTMLElement>(".bx-overlay");
    if (!el || !frame || !stage || !canvas || !overlay) return;

    const tabs = [...el.querySelectorAll<HTMLButtonElement>("[role=tab]")];
    const panels = [...el.querySelectorAll<HTMLElement>("[role=tabpanel]")];
    const ticks = [...el.querySelectorAll<HTMLButtonElement>("[data-tick]")];
    const head = el.querySelector<HTMLElement>(".bx-head");
    const rail = el.querySelector<HTMLElement>(".bx-rail");
    const count = el.querySelector<HTMLElement>("[data-bx-count]");
    const rtl = getComputedStyle(el).direction === "rtl";

    // ---- tabs (work in every mode)
    let kind: BagKind = "green";
    const setKind = (k: BagKind, focus = false) => {
      kind = k;
      tabs.forEach((t) => {
        const on = t.dataset.kind === k;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach((p) => (p.hidden = p.dataset.kind !== k));
      el.dataset.kind = k;
      scene?.setKind(k);
      buildOverlay();
      active = -1;
    };
    const onTabClick = (e: Event) => setKind((e.currentTarget as HTMLElement).dataset.kind as BagKind);
    const onTabKey = (e: KeyboardEvent) => {
      const n = tabs.length;
      const i = tabs.indexOf(e.currentTarget as HTMLButtonElement);
      const d = e.key === "ArrowRight" ? (rtl ? -1 : 1) : e.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
      const j = d ? (i + d + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      setKind(tabs[j].dataset.kind as BagKind, true);
    };
    tabs.forEach((t) => {
      t.addEventListener("click", onTabClick);
      t.addEventListener("keydown", onTabKey);
    });

    // ---- mode
    const params = new URLSearchParams(location.search);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const webgl = (() => {
      try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        return false;
      }
    })();
    const use3d = webgl && !reduced && !saveData && params.get("bag") !== "static";

    let scene: BagScene | null = null;
    let active = -1;
    let overlayItems: { id: string; box: HTMLElement; path: SVGPathElement; dot: SVGCircleElement; i: number }[] = [];
    let svg: SVGSVGElement | null = null;

    function buildOverlay() {
      overlay!.textContent = "";
      overlayItems = [];
      if (!use3d) return;
      svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("class", "bx-lines");
      overlay!.append(svg);
      const panel = panels.find((p) => p.dataset.kind === kind);
      panel?.querySelectorAll<HTMLElement>("[data-anchor]").forEach((li, i) => {
        const box = document.createElement("div");
        box.className = "bx-co";
        box.innerHTML = li.innerHTML; // keeps the no-break spans (e.g. "(G1–G5)")
        box.style.setProperty("--i", String(li.dataset.order ?? i));
        const path = document.createElementNS(SVG, "path");
        path.setAttribute("pathLength", "1");
        const dot = document.createElementNS(SVG, "circle");
        dot.setAttribute("r", "3.5");
        svg!.append(path, dot);
        overlay!.append(box);
        overlayItems.push({ id: li.dataset.anchor!, box, path, dot, i });
      });
    }

    if (!use3d) {
      el.dataset.mode = "static";
      setKind("green");
      return () => {
        tabs.forEach((t) => {
          t.removeEventListener("click", onTabClick);
          t.removeEventListener("keydown", onTabKey);
        });
      };
    }

    el.dataset.mode = "3d";
    setKind("green");
    const lite = matchMedia("(max-width: 899px)").matches;
    const pinMq = matchMedia("(min-height: 560px)");
    const compactMq = matchMedia("(max-width: 899px)"); // callouts as a list under the stage
    let travel = 0;
    let headH = 0; // the heading above the frame (phones), scrolled past before the frame sticks
    let target = 0; // state the scroll asks for
    let manual = 0; // state chosen with the step buttons when not pinned
    let s = 0;

    const measure = () => {
      el.toggleAttribute("data-pin", pinMq.matches);
      if (!pinMq.matches) {
        el.style.height = "";
        return;
      }
      headH = head?.offsetHeight ?? 0;
      travel = Math.round(frame.offsetHeight * (lite ? 2.6 : 3.2));
      el.style.height = `${headH + travel + frame.offsetHeight}px`;
    };
    const progress = () => {
      if (!el.hasAttribute("data-pin")) return manual / (STEPS - 1);
      const top = parseFloat(getComputedStyle(frame).top) || 0;
      return clamp((top - el.getBoundingClientRect().top - headH) / (travel || 1), 0, 1);
    };
    // Each step owns a quarter of the scroll: it holds for the first half, then moves to the next.
    const stateFor = (p: number) => {
      if (!el.hasAttribute("data-pin")) return manual;
      const k = Math.min(STEPS - 1, Math.floor(p * STEPS));
      const u = p * STEPS - k;
      return k + (k < STEPS - 1 ? smooth(0.5, 1, u) : 0);
    };
    const goStep = (k: number) => {
      k = clamp(k, 0, STEPS - 1);
      if (!el.hasAttribute("data-pin")) {
        manual = k;
        kick();
        return;
      }
      const top = el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(frame).top) || 0);
      scrollTo({ top: top + headH + (travel * (k + 0.1)) / STEPS + 1, behavior: "smooth" });
    };
    const onTick = (e: Event) => goStep(Number((e.currentTarget as HTMLElement).dataset.tick) - 1);
    // Keyboard: tabbing into a step (e.g. its call to action) brings that step on screen.
    const onFocus = (e: FocusEvent) => {
      const li = (e.target as HTMLElement).closest<HTMLElement>(".bx-step");
      if (!li) return;
      const k = [...(li.parentElement?.children ?? [])].indexOf(li);
      if (k >= 0 && k !== active) goStep(k);
    };
    el.addEventListener("focusin", onFocus);
    ticks.forEach((t) => t.addEventListener("click", onTick));

    // Swipe on the stage: next / previous step.
    let sx = 0;
    let sy = 0;
    const onDown = (e: PointerEvent) => {
      sx = e.clientX;
      sy = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.3) goStep(active + ((dx < 0) !== rtl ? 1 : -1));
    };
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointerup", onUp);

    // ---- UI sync
    const setActive = (k: number) => {
      if (k === active) return;
      active = k;
      panels.forEach((p) => p.querySelectorAll<HTMLElement>(".bx-step").forEach((li, i) => li.toggleAttribute("data-on", i === k)));
      ticks.forEach((t) => t.toggleAttribute("data-on", Number(t.dataset.tick) - 1 === k));
      if (count) count.textContent = `${pad(k + 1)} / ${pad(STEPS)}`;
      el.toggleAttribute("data-step-gt0", k > 0);
    };

    /** Distance from the stage's outer edge to the site's content column (as on the rail). */
    const contentGutter = () => {
      if (!rail) return 16;
      const rr = rail.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const cs = getComputedStyle(rail);
      const pad = parseFloat(rtl ? cs.paddingLeft : cs.paddingRight) || 0;
      return Math.max(16, rtl ? rr.left + pad - sr.left : sr.right - (rr.right - pad));
    };

    // Labels sit in two reserved columns outside the object's screen bounds, so
    // they never cover geometry; each goes to the side its anchor is on.
    const placeOverlay = () => {
      if (!scene || !svg) return;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (compactMq.matches) return; // phones: callouts are the list under the stage
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const anchors = scene.anchors();
      const bb = scene.bounds();
      // labels stay inside the site's content column (its gutter, as on the rail)
      // outer edge: the content gutter; inner edge (towards the text column): a small margin
      const outer = contentGutter();
      const g = { l: rtl ? outer : 16, r: rtl ? 16 : outer };
      const gap = 22;
      const room = { l: bb.x0 - gap - g.l, r: w - g.r - (bb.x1 + gap) };
      const colW = { l: Math.min(250, room.l), r: Math.min(250, room.r) };
      const mid = (bb.x0 + bb.x1) / 2;
      const items = overlayItems
        .map((it) => ({ it, a: anchors.find((x) => x.id === it.id) }))
        .filter((x): x is { it: (typeof overlayItems)[number]; a: NonNullable<(typeof anchors)[number]> } => !!x.a);
      const sides: Record<"l" | "r", typeof items> = { l: [], r: [] };
      for (const x of items) {
        let side: "l" | "r" = x.a.x < mid ? "l" : "r";
        if (colW[side] < 130) side = side === "l" ? "r" : "l";
        sides[side].push(x);
      }
      for (const side of ["l", "r"] as const) {
        const cw = Math.max(130, colW[side]);
        const list = sides[side].sort((p, q) => p.a.y - q.a.y);
        let lastY = -Infinity;
        for (const { it, a } of list) {
          const bh = it.box.offsetHeight || 40;
          let y = clamp(a.y, bh / 2 + 8, h - bh / 2 - 8);
          if (a.on) {
            y = Math.max(y, lastY + bh + 16);
            lastY = y + bh / 2;
            y = Math.min(y, h - bh / 2 - 8);
          }
          // the column's inner edge, next to the object
          const inner = side === "l" ? bb.x0 - gap : bb.x1 + gap;
          const x = side === "l" ? Math.max(g.l, inner - cw) : Math.min(inner, w - g.r - cw);
          const edge = side === "l" ? x + cw : x;
          it.box.dataset.side = side;
          it.box.style.width = `${cw}px`;
          it.box.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - bh / 2).toFixed(1)}px, 0)`;
          const ex = side === "l" ? edge + 4 : edge - 4;
          const elbow = side === "l" ? Math.max(ex + 10, Math.min(a.x - 14, ex + 26)) : Math.min(ex - 10, Math.max(a.x + 14, ex - 26));
          it.path.setAttribute("d", `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${elbow.toFixed(1)} ${y.toFixed(1)} L${ex.toFixed(1)} ${y.toFixed(1)}`);
          it.dot.setAttribute("cx", a.x.toFixed(1));
          it.dot.setAttribute("cy", a.y.toFixed(1));
          for (const n of [it.box, it.path, it.dot]) n.toggleAttribute("data-on", a.on);
        }
      }
    };

    // ---- render loop (only while on screen and the tab is visible)
    let raf = 0;
    let running = false;
    let inView = false;
    let last = performance.now();
    const t0 = last;
    const loop = (now: number) => {
      raf = 0;
      if (!scene || !running) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const p = progress();
      target = stateFor(p);
      s += (target - s) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - s) < 0.0005) s = target;
      scene.render(s, (now - t0) / 1000);
      placeOverlay();
      setActive(clamp(Math.round(s), 0, STEPS - 1));
      el.style.setProperty("--p", el.hasAttribute("data-pin") ? p.toFixed(4) : (s / (STEPS - 1)).toFixed(4));
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      running = inView && !document.hidden && !!scene;
      if (running && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const resize = () => {
      measure();
      if (scene) {
        // Wide layout: leave ~230 px callout columns either side inside the content column.
        const sw = stage.clientWidth || 1;
        const fillW = clamp((sw - contentGutter() - 16 - 2 * (230 + 22)) / sw, 0.26, 0.46);
        scene.resize(sw, stage.clientHeight, Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75), { compact: compactMq.matches, fillW });
      }
      kick();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    ro.observe(frame);
    pinMq.addEventListener("change", resize);
    measure();

    const viewIO = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      kick();
    });
    viewIO.observe(el);
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);

    // ---- load three + the scene when the section is ~600 px away
    let disposed = false;
    const loadIO = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        loadIO.disconnect();
        try {
          const css = getComputedStyle(document.documentElement);
          const fam = (v: string, fb: string) => css.getPropertyValue(v).trim() || fb;
          const fonts = {
            display: fam("--font-serif-display", "Georgia, serif"),
            sans: fam("--font-sans-body", "system-ui, sans-serif"),
            ethiopic: fam("--font-et-display", "serif"),
          };
          await Promise.all([
            document.fonts.load(`400 40px ${fonts.display}`),
            document.fonts.load(`italic 300 40px ${fonts.display}`),
            document.fonts.load(`700 40px ${fonts.sans}`),
            document.fonts.load(`700 40px ${fonts.ethiopic}`, "እሴት ቡና"),
          ]).catch(() => {});
          const { createBagScene } = await import("./bag-scene");
          if (disposed) return;
          const sc = await createBagScene({ canvas, lite, fonts, labelFront, labelBack });
          if (disposed) {
            sc.dispose();
            return;
          }
          scene = sc;
          scene.setKind(kind);
          el.toggleAttribute("data-ready", true);
          if (process.env.NODE_ENV !== "production")
            Object.assign(window, { __bagStill: sc.still }); // renders the fallback stills (dev only)
          resize();
        } catch (err) {
          console.error("bag scene failed", err);
          el.dataset.mode = "static";
          el.removeAttribute("data-pin");
          el.style.height = "";
        }
      },
      { rootMargin: "600px 0px" },
    );
    loadIO.observe(el);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      running = false;
      ro.disconnect();
      viewIO.disconnect();
      loadIO.disconnect();
      pinMq.removeEventListener("change", resize);
      document.removeEventListener("visibilitychange", onVis);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointerup", onUp);
      ticks.forEach((t) => t.removeEventListener("click", onTick));
      el.removeEventListener("focusin", onFocus);
      tabs.forEach((t) => {
        t.removeEventListener("click", onTabClick);
        t.removeEventListener("keydown", onTabKey);
      });
      scene?.dispose();
      scene = null;
      el.removeAttribute("data-pin");
      el.removeAttribute("data-ready");
      el.style.height = "";
    };
  }, [labelFront, labelBack]);

  return (
    <section ref={ref} className={className} data-mode="static">
      {children}
    </section>
  );
}
