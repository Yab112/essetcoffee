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
  }, [path]);

  return null;
}
