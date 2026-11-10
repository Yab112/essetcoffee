"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Arrow, Check, Plus } from "./icons";

// The sample tray: lot codes a buyer wants samples of, kept in localStorage so
// it survives navigation. A tiny external store; no context provider needed.

const KEY = "eset:sample-tray";
const EVENT = "eset:tray";
const EMPTY: string[] = [];
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as string[]).filter((s) => typeof s === "string").slice(0, 30) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: keep it in memory */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTray() {
  const lots = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    lots,
    has: (code: string) => lots.includes(code),
    toggle: (code: string) => write(lots.includes(code) ? lots.filter((c) => c !== code) : [...lots, code]),
    clear: () => write([]),
  };
}

export function TrayToggle({
  code,
  addLabel,
  addedLabel,
  variant = "icon",
}: {
  code: string;
  addLabel: string;
  addedLabel: string;
  variant?: "icon" | "button";
}) {
  const tray = useTray();
  const on = tray.has(code);
  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={() => tray.toggle(code)}
        aria-pressed={on}
        className={`btn ${on ? "btn-outline text-forest" : "btn-primary"}`}
      >
        {on ? <Check /> : <Plus />}
        {on ? addedLabel : addLabel}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => tray.toggle(code)}
      aria-pressed={on}
      title={on ? addedLabel : addLabel}
      // A plain, labelled button (not an icon in a circle): the label shows from
      // small tablets up; phones get the symbol with the label for screen readers.
      className={`relative z-10 inline-flex h-11 min-w-11 shrink-0 items-center justify-center sm:h-9 sm:min-w-0 gap-2 border px-3 text-[0.8rem] font-semibold whitespace-nowrap transition-colors ${
        on ? "border-forest bg-forest text-paper" : "border-ink/25 text-ink hover:border-forest hover:bg-forest hover:text-paper"
      }`}
    >
      {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
      <span className="sr-only sm:not-sr-only">{on ? addedLabel : addLabel}</span>
    </button>
  );
}

/** Floating bar that appears once something is in the tray. */
export function TrayBar({ label, cta, clearLabel, contactHref }: { label: string; cta: string; clearLabel: string; contactHref: string }) {
  const tray = useTray();
  if (tray.lots.length === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 px-4 md:bottom-4">
      <div className="mx-auto flex max-w-xl items-center gap-3 bg-forest-950 py-2.5 ps-5 pe-2.5 text-paper shadow-[0_20px_50px_-15px_rgb(0_0_0/0.5)]">
        <span className="num text-sm">{label.replace("{n}", String(tray.lots.length))}</span>
        <button type="button" onClick={tray.clear} className="link ms-auto text-xs text-forest-300">
          {clearLabel}
        </button>
        <Link href={`${contactHref}?type=sample`} className="btn btn-light h-10 px-4 text-[0.85rem]">
          {cta} <Arrow />
        </Link>
      </div>
    </div>
  );
}
