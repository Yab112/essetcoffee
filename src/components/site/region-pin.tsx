"use client";

import { useEffect, useRef } from "react";

// Pinned region explorer on the home page. On wide, tall-enough screens with
// motion allowed, the section is a tall track and its frame is CSS-sticky;
// this only reads how far the track has scrolled (a passive, rAF-throttled
// listener) and marks the matching region active. Native scrolling is never
// intercepted, so the page always scrolls on past the last region.
// Everywhere else (phones, short screens, reduced motion, no JS) the section
// is a plain stacked list and this does nothing.

const PIN = "(min-width: 900px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
const pad = (n: number) => String(n).padStart(2, "0");

export function RegionPin({ n, className, children }: { n: number; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const frame = el?.querySelector<HTMLElement>(".rx-frame");
    if (!el || !frame || !n) return;
    const rows = [...el.querySelectorAll<HTMLElement>(".rx-list > li")];
    const marks = [...el.querySelectorAll<Element>("[data-layer], [data-dot]")];
    const count = el.querySelector<HTMLElement>("[data-rx-count]");
    const mq = matchMedia(PIN);
    let current = 0;
    let raf = 0;

    const activate = (i: number) => {
      if (i === current) return;
      current = i;
      el.style.setProperty("--i", String(Math.max(i, 1)));
      rows.forEach((r, k) => r.toggleAttribute("data-on", k + 1 === i));
      for (const m of marks) {
        const k = (m as HTMLElement).dataset.layer ?? (m as HTMLElement).dataset.dot;
        m.toggleAttribute("data-on", k === String(i));
      }
      if (count) count.textContent = `${pad(Math.max(i, 1))} / ${pad(n)}`;
    };

    const update = () => {
      raf = 0;
      if (!el.hasAttribute("data-pin")) return;
      const box = el.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(frame).top) || 0;
      const travel = Math.max(1, box.height - frame.offsetHeight);
      const p = Math.min(1, Math.max(0, (top - box.top) / travel));
      el.style.setProperty("--p", p.toFixed(4));
      activate(Math.min(n, Math.floor(p * n) + 1));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const apply = () => {
      el.toggleAttribute("data-pin", mq.matches);
      if (!mq.matches) activate(0);
      update();
    };
    // Tabbing through the names shows each one, whatever the scroll position.
    const onFocus = (e: FocusEvent) => {
      const li = (e.target as HTMLElement).closest(".rx-list > li");
      if (li && el.hasAttribute("data-pin")) activate(rows.indexOf(li as HTMLElement) + 1);
    };

    apply();
    mq.addEventListener("change", apply);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    el.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      el.removeEventListener("focusin", onFocus);
      el.removeAttribute("data-pin");
    };
  }, [n]);

  return (
    <section ref={ref} className={className} style={{ "--n": n } as React.CSSProperties}>
      {children}
    </section>
  );
}
