"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// The home hero's optional background video. The hero photo underneath is the
// poster and the LCP element; this only adds the video once the page is idle,
// and never with reduced motion, Save-Data or a 2G/3G connection. It pauses
// when scrolled away or when the tab is hidden, and a real pause/play button
// (rendered into the hero's fact rail) lets anyone stop it (WCAG 2.2.2).

type Conn = { saveData?: boolean; effectiveType?: string };

export function HeroVideo({
  src,
  portraitSrc,
  controlSlot,
  pauseLabel,
  playLabel,
}: {
  src: string;
  portraitSrc?: string;
  /** id of the element in the fact rail that receives the pause/play button. */
  controlSlot: string;
  pauseLabel: string;
  playLabel: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState("");
  const [shown, setShown] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const userPausedRef = useRef(false);

  // Pick the file and attach it only after the page is idle.
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: Conn }).connection;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (conn?.saveData || /(^|-)(2g|3g)$/.test(conn?.effectiveType ?? "")) return;
    const portrait = portraitSrc && matchMedia("(max-width: 767px) and (orientation: portrait)").matches;
    const pick = portrait ? portraitSrc : src;
    const start = () => setUrl(pick);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(start, 1200);
    return () => window.clearTimeout(id);
  }, [src, portraitSrc]);

  // Play only while on screen and the tab is visible.
  useEffect(() => {
    const v = video.current;
    if (!url || !v) return;
    setSlot(document.getElementById(controlSlot));
    let onScreen = true;
    const sync = () => {
      if (onScreen && !document.hidden && !userPausedRef.current) v.play().catch(() => {});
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
  }, [url, controlSlot]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    const next = !userPaused;
    userPausedRef.current = next;
    setUserPaused(next);
    if (next) v.pause();
    else v.play().catch(() => {});
  };

  if (!url) return null;
  return (
    <>
      <video
        ref={video}
        src={url}
        muted
        loop
        playsInline
        autoPlay
        preload="none"
        aria-hidden
        onPlaying={() => setShown(true)}
        className="hero-video absolute inset-0 size-full object-cover object-[50%_60%]"
        data-shown={shown || undefined}
      />
      {slot &&
        shown &&
        createPortal(
          <button
            type="button"
            onClick={toggle}
            aria-label={userPaused ? playLabel : pauseLabel}
            aria-pressed={userPaused}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/40 transition-colors hover:border-paper hover:bg-white/10"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
              {userPaused ? <path d="M8 5.5v13l10.5-6.5L8 5.5Z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
            </svg>
          </button>,
          slot,
        )}
    </>
  );
}
