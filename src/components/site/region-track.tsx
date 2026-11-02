"use client";

import { useEffect, useRef } from "react";

// Pinned horizontal region track on the home page. On wide, tall-enough
// screens with motion allowed, the section becomes a tall block whose frame
// is CSS-sticky; vertical scroll distance maps 1:1 onto the track's sideways
// travel. This only reads scroll position (passive, rAF-throttled) and writes
// transforms: native scrolling is never intercepted, and the page carries on
// to the next section after the last region. On phones the panels are a
// native swipe carousel (CSS scroll-snap) and this only updates its counter.

const PIN = "(min-width: 900px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
const pad = (n: number) => String(n).padStart(2, "0");

export function RegionTrack({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const frame = el?.querySelector<HTMLElement>(".rx-frame");
    const viewport = el?.querySelector<HTMLElement>(".rx-viewport");
    const track = el?.querySelector<HTMLElement>(".rx-track");
    if (!el || !frame || !viewport || !track) return;
    const panels = [...track.querySelectorAll<HTMLElement>(".rx-panel")];
    const intro = track.querySelector<HTMLElement>(".rx-intro-panel");
    const photos = panels.map((p) => p.querySelector<HTMLElement>(".rx-photo-img"));
    const ticks = [...el.querySelectorAll<HTMLElement>("[data-tick]")];
    const count = el.querySelector<HTMLElement>("[data-rx-count]");
    const rtl = getComputedStyle(el).direction === "rtl";
    const mq = matchMedia(PIN);
    let travel = 0;
    let starts: number[] = []; // track offset that brings each panel to the frame's start
    let raf = 0;
    let active = -1;

    const measure = () => {
      if (!el.hasAttribute("data-pin")) return;
      track.style.transform = "";
      const vw = viewport.clientWidth;
      travel = Math.max(0, track.scrollWidth - vw);
      const t = track.getBoundingClientRect();
      const gutter = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
      starts = panels.map((p) => {
        const r = p.getBoundingClientRect();
        const off = rtl ? t.right - r.right : r.left - t.left;
        return Math.min(travel, Math.max(0, off - gutter));
      });
      el.style.height = `${travel + frame.offsetHeight}px`;
      update();
    };

    const progress = () => {
      const top = parseFloat(getComputedStyle(frame).top) || 0;
      return Math.min(travel, Math.max(0, top - el.getBoundingClientRect().top));
    };

    const update = () => {
      raf = 0;
      if (!el.hasAttribute("data-pin")) return;
      const x = progress();
      track.style.transform = `translate3d(${rtl ? x : -x}px,0,0)`;
      // Reads first, then writes.
      const vw = viewport.clientWidth;
      const centre = viewport.getBoundingClientRect().left + vw / 2;
      const rects = panels.map((p) => p.getBoundingClientRect());
      rects.forEach((r, k) => {
        const img = photos[k];
        // The photo drifts ~8% slower than its panel.
        if (img) img.style.transform = `translate3d(${(-(r.left + r.width / 2 - centre) * 0.08).toFixed(1)}px,0,0) scale(1.12)`;
      });
      // Active: the panel (or the intro, -1) whose centre is nearest the frame's centre.
      const introRect = intro?.getBoundingClientRect();
      let i = -1;
      let best = introRect ? Math.abs(introRect.left + introRect.width / 2 - centre) : Infinity;
      rects.forEach((r, k) => {
        const d = Math.abs(r.left + r.width / 2 - centre);
        if (d < best) {
          best = d;
          i = k;
        }
      });
      el.style.setProperty("--p", travel ? (x / travel).toFixed(4) : "0");
      if (i !== active) {
        active = i;
        ticks.forEach((tk, k) => tk.toggleAttribute("data-on", k === i));
        if (count) count.textContent = `${pad(i + 1)} / ${pad(panels.length)}`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const reset = () => {
      el.style.height = "";
      track.style.transform = "";
      photos.forEach((p) => p && (p.style.transform = ""));
    };
    const apply = () => {
      el.toggleAttribute("data-pin", mq.matches);
      if (mq.matches) measure();
      else reset();
    };
    const go = (k: number, smooth: boolean) => {
      const top = el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(frame).top) || 0);
      window.scrollTo({ top: top + (starts[k] ?? 0), behavior: smooth ? "smooth" : "instant" });
    };
    const onTick = (e: Event) => {
      const k = Number((e.currentTarget as HTMLElement).dataset.tick) - 1;
      go(k, !matchMedia("(prefers-reduced-motion: reduce)").matches);
    };
    // Tabbing to a panel's link brings that panel on screen.
    const onFocus = (e: FocusEvent) => {
      if (!el.hasAttribute("data-pin")) return;
      const p = (e.target as HTMLElement).closest<HTMLElement>(".rx-panel");
      if (p) go(panels.indexOf(p), false);
      else if ((e.target as HTMLElement).closest(".rx-intro-panel")) go(-1, false);
    };

    // Phones: the chapters are a native swipe carousel; this only keeps the
    // counter and progress line in step and makes the strip keyboard-scrollable.
    const mob = matchMedia("(max-width: 899px)");
    const mcount = el.querySelector<HTMLElement>("[data-rx-mcount]");
    let io: IntersectionObserver | null = null;
    const setupMob = () => {
      io?.disconnect();
      io = null;
      if (!mob.matches) {
        viewport.removeAttribute("tabindex");
        return;
      }
      viewport.tabIndex = 0;
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            const k = panels.indexOf(e.target as HTMLElement);
            if (mcount) mcount.textContent = `${pad(k + 1)} / ${pad(panels.length)}`;
            el.style.setProperty("--mp", ((k + 1) / panels.length).toFixed(4));
          }
        },
        { root: viewport, threshold: 0.6 },
      );
      panels.forEach((p) => io!.observe(p));
    };
    setupMob();
    mob.addEventListener("change", setupMob);

    const ro = new ResizeObserver(() => apply());
    ro.observe(viewport);
    apply();
    mq.addEventListener("change", apply);
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("focusin", onFocus);
    ticks.forEach((tk) => tk.addEventListener("click", onTick));
    return () => {
      io?.disconnect();
      mob.removeEventListener("change", setupMob);
      cancelAnimationFrame(raf);
      ro.disconnect();
      mq.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("focusin", onFocus);
      ticks.forEach((tk) => tk.removeEventListener("click", onTick));
      el.removeAttribute("data-pin");
      reset();
    };
  }, []);

  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  );
}
