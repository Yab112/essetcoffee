"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Scroll-reveal for the whole site in one small observer. Elements marked
// `.reveal`, and the children of `[data-stagger]` (table rows, list items),
// fade and rise as they enter the viewport; items that arrive together are
// staggered 50 ms apart. Content is never hidden without JavaScript or under
// prefers-reduced-motion: only elements this observer is waiting on carry
// `data-rv-wait` (the hidden state), anything already on screen is left alone,
// and rows rendered later (filters) simply appear. CSS: site.css.

const SELECTOR = ".reveal, [data-stagger] > *";

export function RevealObserver() {
  const path = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Wait until the page has finished hydrating: marking server-rendered
    // elements before React has claimed them is a hydration mismatch (the
    // streamed page hydrates after this layout-level component).
    let cleanup: (() => void) | undefined;
    let idle = 0;
    const ric = typeof requestIdleCallback === "function";
    const run = () => {
      cleanup = setup();
    };
    const schedule = () => {
      idle = ric ? requestIdleCallback(run, { timeout: 1500 }) : window.setTimeout(run, 200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (ric) cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      cleanup?.();
    };

    function setup() {
      const vh = window.innerHeight;
      // Only what is still below the fold waits; never anything already seen.
      const els = [...document.querySelectorAll<HTMLElement>(SELECTOR)].filter(
        (el) => !el.hasAttribute("data-rv-done") && el.getBoundingClientRect().top >= vh,
      );

      const io = new IntersectionObserver(
        (entries) => {
          let k = 0;
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            const el = e.target as HTMLElement;
            el.style.setProperty("--rv-d", `${Math.min(k++, 8) * 50}ms`);
            el.removeAttribute("data-rv-wait");
            el.setAttribute("data-rv-done", "");
            io.unobserve(el);
          }
        },
        { rootMargin: "0px 0px -6% 0px" },
      );
      for (const el of els) {
        el.setAttribute("data-rv-wait", "");
        io.observe(el);
      }
      return () => {
        io.disconnect();
        for (const el of els) el.removeAttribute("data-rv-wait");
      };
    }
  }, [path]);

  return null;
}
