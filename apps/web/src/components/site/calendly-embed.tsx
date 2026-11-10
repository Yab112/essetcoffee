"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "./icons";

// Calendly's inline booking page as a plain iframe: no widget script, and the
// iframe is only created when the frame scrolls near the viewport or the
// visitor presses the button, so the page itself stays as light as the rest
// of the site. The frame keeps its height before and after, so nothing jumps.

const BRAND = "background_color=f5f0e7&text_color=15201b&primary_color=124234";

export function CalendlyEmbed({
  url,
  title,
  showLabel,
  loadingLabel,
  openLabel,
}: {
  url: string;
  title: string;
  showLabel: string;
  loadingLabel: string;
  openLabel: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [src, setSrc] = useState("");

  useEffect(() => {
    const el = box.current;
    if (!el || on) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [on]);

  useEffect(() => {
    if (!on) return;
    const sep = url.includes("?") ? "&" : "?";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs window.location, client only
    setSrc(`${url}${sep}embed_domain=${encodeURIComponent(window.location.host)}&embed_type=Inline&hide_gdpr_banner=1&${BRAND}`);
  }, [on, url]);

  return (
    <div>
      <div ref={box} className="relative h-[46rem] overflow-hidden border border-line bg-[#fbf8f2] md:h-[44rem]">
        {src ? (
          <iframe src={src} title={title} className="absolute inset-0 size-full" loading="lazy" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center">
            <CalendarMark />
            <button type="button" onClick={() => setOn(true)} className="btn btn-primary">
              {on ? loadingLabel : showLabel}
            </button>
          </div>
        )}
      </div>
      <a href={url} target="_blank" rel="noreferrer" className="link mt-4 inline-flex items-center gap-1.5 text-sm text-ink-soft">
        {openLabel} <ArrowUpRight className="size-3.5" />
      </a>
    </div>
  );
}

/** A small month grid drawn in line, as the placeholder until the calendar loads. */
function CalendarMark() {
  return (
    <svg viewBox="0 0 84 70" className="w-24 text-forest" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <rect x="1" y="7" width="82" height="62" />
      <path d="M1 19h82M20 1v12M64 1v12" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4, 5, 6].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={6 + c * 11}
            y={25 + r * 11}
            width="6"
            height="6"
            fill={r === 1 && c === 3 ? "currentColor" : "none"}
            strokeOpacity={r === 1 && c === 3 ? 1 : 0.45}
          />
        )),
      )}
    </svg>
  );
}
