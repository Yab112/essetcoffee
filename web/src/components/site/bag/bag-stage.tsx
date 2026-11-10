"use client";

import { useEffect, useRef } from "react";

// "What's in the bag": tabs, and the steps moving sideways.
// - Wide screens with motion allowed ([data-pin]): the frame sticks while the
//   section's extra height scrolls by, and the scroll position slides the
//   steps horizontally (CSS reads --pos). Scroll is only read, never hijacked.
// - Otherwise the steps are a native horizontal scroll-snap row (swipe); the
//   rail follows whichever step is in view.
// Both modes: the rail ticks jump to a step; the card on the bag and the
// counter follow the current step.

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

export function BagStage({ className, steps, children }: { className?: string; steps: number; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const frame = el?.querySelector<HTMLElement>(".bx-frame");
    if (!el || !frame) return;

    const tabs = [...el.querySelectorAll<HTMLButtonElement>("[role=tab]")];
    const panels = [...el.querySelectorAll<HTMLElement>("[role=tabpanel]")];
    const count = el.querySelector<HTMLElement>("[data-bx-count]");
    const rtl = getComputedStyle(el).direction === "rtl";
    const wide = window.matchMedia("(min-width: 900px)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    let kind = "green";
    let active = 0;
    let pinned = false;
    let raf = 0;

    const panel = () => panels.find((p) => p.dataset.kind === kind)!;
    const row = () => panel().querySelector<HTMLElement>(".bx-steps")!;

    // ---- the current step: steps, card on the bag, rail
    const show = (i: number) => {
      if (i === active && el.dataset.kind === kind) return;
      active = i;
      el.dataset.kind = kind;
      el.querySelectorAll<HTMLElement>(".bx-step, .bx-card, [data-tick]").forEach((n) => {
        const owner = n.closest<HTMLElement>("[role=tabpanel], .bx-ticks")?.dataset.kind ?? n.dataset.kind;
        n.toggleAttribute("data-on", owner === kind && Number(n.dataset.step ?? n.dataset.tick) === i);
      });
      if (count) count.textContent = `${pad(i + 1)} / ${pad(steps)}`;
    };

    // ---- pinned: vertical scroll → horizontal position
    const range = () => Math.max(1, el.offsetHeight - frame.offsetHeight);
    const headerH = () => parseFloat(getComputedStyle(frame).top) || 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!pinned) return;
        const p = clamp((headerH() - el.getBoundingClientRect().top) / range(), 0, 1);
        const r = p * (steps - 1);
        const base = Math.min(steps - 2, Math.floor(r));
        // each step rests, then slides on to the next
        const pos = r >= steps - 1 ? steps - 1 : base + smooth(0.55, 1, r - base);
        el.style.setProperty("--pos", pos.toFixed(4));
        el.style.setProperty("--p", p.toFixed(4));
        show(Math.round(pos));
      });
    };

    // ---- swipe row: follow the step in view
    const onRowScroll = () => {
      if (pinned) return;
      const r = row();
      const i = clamp(Math.round(Math.abs(r.scrollLeft) / Math.max(1, r.clientWidth)), 0, steps - 1);
      el.style.setProperty("--p", String(steps > 1 ? i / (steps - 1) : 1));
      show(i);
    };

    const goTo = (i: number) => {
      if (pinned) {
        const top = window.scrollY + el.getBoundingClientRect().top - headerH() + (i / (steps - 1)) * range();
        window.scrollTo({ top, behavior: still.matches ? "auto" : "smooth" });
      } else {
        const r = row();
        r.scrollTo({ left: (rtl ? -1 : 1) * i * r.clientWidth, behavior: still.matches ? "auto" : "smooth" });
      }
    };

    // ---- mode
    const setMode = () => {
      pinned = wide.matches && !still.matches;
      el.toggleAttribute("data-pin", pinned);
      el.style.setProperty("--n", String(steps));
      if (pinned) onScroll();
      else {
        el.style.removeProperty("--pos");
        onRowScroll();
      }
    };

    // ---- tabs
    const setKind = (k: string, focus = false) => {
      kind = k;
      tabs.forEach((t) => {
        const on = t.dataset.kind === k;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach((p) => (p.hidden = p.dataset.kind !== k));
      active = -1;
      if (pinned) onScroll();
      else {
        row().scrollTo({ left: 0 });
        onRowScroll();
      }
    };
    const onTabClick = (e: Event) => setKind((e.currentTarget as HTMLElement).dataset.kind!);
    const onTabKey = (e: KeyboardEvent) => {
      const n = tabs.length;
      const i = tabs.indexOf(e.currentTarget as HTMLButtonElement);
      const d = e.key === "ArrowRight" ? (rtl ? -1 : 1) : e.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
      const j = d ? (i + d + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      setKind(tabs[j].dataset.kind!, true);
    };
    const onTick = (e: Event) => goTo(Number((e.currentTarget as HTMLElement).dataset.tick));
    // Keyboard users tabbing to a step's link: bring that step into view.
    const onFocus = (e: FocusEvent) => {
      const s = (e.target as HTMLElement).closest<HTMLElement>(".bx-step");
      if (s && pinned && Number(s.dataset.step) !== active) goTo(Number(s.dataset.step));
    };

    tabs.forEach((t) => {
      t.addEventListener("click", onTabClick);
      t.addEventListener("keydown", onTabKey);
    });
    const ticks = [...el.querySelectorAll<HTMLButtonElement>("[data-tick]")];
    ticks.forEach((t) => t.addEventListener("click", onTick));
    panels.forEach((p) => p.querySelector(".bx-steps")?.addEventListener("scroll", onRowScroll, { passive: true }));
    el.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    wide.addEventListener("change", setMode);
    still.addEventListener("change", setMode);
    el.dataset.kind = kind;
    setMode();

    return () => {
      cancelAnimationFrame(raf);
      tabs.forEach((t) => {
        t.removeEventListener("click", onTabClick);
        t.removeEventListener("keydown", onTabKey);
      });
      ticks.forEach((t) => t.removeEventListener("click", onTick));
      panels.forEach((p) => p.querySelector(".bx-steps")?.removeEventListener("scroll", onRowScroll));
      el.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      wide.removeEventListener("change", setMode);
      still.removeEventListener("change", setMode);
    };
  }, [steps]);

  return (
    <section ref={ref} className={className} aria-labelledby="bag-title" data-kind="green">
      {children}
    </section>
  );
}
