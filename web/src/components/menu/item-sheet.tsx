"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bean, ChevronRight, Clock, Egg, Fish, Flame, Grip, Milk, Nut, Sprout, Wheat, X, type LucideIcon } from "lucide-react";
import { ALLERGENS, CAFFEINE_LABELS, DIET_TAGS, itemPhotos, LABEL_TAGS, labelOf, ROAST_LABELS, SPICE_LEVELS, spiceOf, TEMPERATURE_LABELS } from "@eset/core/menu-format";
import { hoursText } from "@eset/core/menu-time";
import type { PublicMenuItem } from "@eset/core/types/menu";
import { crop, groupHint, menuHref, money, pick, priceOf, wide, type Lang, type Words } from "./text";

// One item, opened from the list: a bottom sheet on phones, a centred dialog
// on wider screens. It is in the page's HTML when the address has ?item=<id>,
// so the link works before (and without) JavaScript; the close control is a
// link back to the list for the same reason.

const ALLERGEN_ICONS: Record<string, LucideIcon> = { milk: Milk, egg: Egg, gluten: Wheat, nuts: Nut, peanuts: Bean, soy: Sprout, sesame: Grip, fish: Fish };

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Close when the sheet is pulled down this far (px). */
const PULL_TO_CLOSE = 110;

export function ItemSheet({
  item,
  pairs,
  lang,
  t,
  today,
  status,
  onClose,
  onOpen,
}: {
  item: PublicMenuItem;
  /** "Goes well with": items still on the menu. */
  pairs: PublicMenuItem[];
  lang: Lang;
  t: Words;
  today: string;
  /** "Sold out" or "Available from 7:00"; null when it can be had now. */
  status: string | null;
  onClose: () => void;
  onOpen: (id: string) => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // The page behind stays put.
  useEffect(() => {
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, []);

  // A new item (first open, or a "Goes well with" tap): start at the top, focus inside.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    dialog.current?.focus({ preventScroll: true });
  }, [item.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Tab stays inside the sheet.
  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !dialog.current) return;
    const stops = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!stops.length) return e.preventDefault();
    const first = stops[0];
    const last = stops[stops.length - 1];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === dialog.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // Pull down to close: only from the top of the sheet, and only for a mostly vertical move.
  const pull = useRef<{ x: number; y: number; on: boolean | null; dy: number } | null>(null);
  function touchStart(e: React.TouchEvent) {
    pull.current = (scroller.current?.scrollTop ?? 0) > 0 ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, on: null, dy: 0 };
  }
  function touchMove(e: React.TouchEvent) {
    const p = pull.current;
    const el = dialog.current;
    if (!p || !el) return;
    const dx = e.touches[0].clientX - p.x;
    const dy = e.touches[0].clientY - p.y;
    if (p.on == null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      p.on = dy > 0 && Math.abs(dy) > Math.abs(dx);
    }
    if (!p.on) return;
    p.dy = Math.max(0, dy);
    el.style.transition = "none";
    el.style.transform = `translateY(${p.dy}px)`;
  }
  function touchEnd() {
    const p = pull.current;
    const el = dialog.current;
    pull.current = null;
    if (!p?.on || !el) return;
    if (p.dy > PULL_TO_CLOSE) return onClose();
    el.style.transition = "transform 180ms ease-out";
    el.style.transform = "";
  }

  const closeHref = menuHref(lang);
  const closeClick = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onClose();
  };

  const name = pick(lang, item.name, item.nameAm);
  const short = pick(lang, item.description, item.descriptionAm);
  const long = pick(lang, item.details, item.detailsAm);
  const photos = itemPhotos(item);
  const price = priceOf(item, today);
  const spice = spiceOf(item);
  const labels = [...LABEL_TAGS, ...DIET_TAGS].filter((x) => item.tags.includes(x.key));
  const facts = [
    item.calories != null ? t.kcal(item.calories) : null,
    item.caffeine ? CAFFEINE_LABELS[item.caffeine][lang === "am" ? "am" : "label"] : null,
    item.temperature ? TEMPERATURE_LABELS[item.temperature][lang === "am" ? "am" : "label"] : null,
    item.roast ? ROAST_LABELS[item.roast][lang === "am" ? "am" : "label"] : null,
  ].filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <Link href={closeHref} prefetch={false} onClick={closeClick} aria-hidden tabIndex={-1} className="absolute inset-0 animate-in bg-black/50 duration-200 fade-in motion-reduce:animate-none" />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-item-name"
        tabIndex={-1}
        onKeyDown={trap}
        onTouchStart={touchStart}
        onTouchMove={touchMove}
        onTouchEnd={touchEnd}
        onTouchCancel={touchEnd}
        className="relative flex max-h-[92dvh] w-full animate-in flex-col overflow-hidden rounded-t-2xl bg-[#fbf8f3] shadow-2xl duration-200 outline-none slide-in-from-bottom-8 motion-reduce:animate-none sm:max-h-[88dvh] sm:max-w-lg sm:rounded-2xl"
      >
        <Link
          href={closeHref}
          prefetch={false}
          onClick={closeClick}
          aria-label={t.close}
          className="absolute end-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-[#fbf8f3]/95 text-[#124234] shadow-[0_0_0_1px_rgb(18_66_52/0.15)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124234]"
        >
          <X className="size-5" aria-hidden />
        </Link>

        <div ref={scroller} className="relative overflow-y-auto overscroll-contain">
          {/* the grip scrolls away with the photo */}
          <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex justify-center pt-2 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-white/80 shadow-[0_0_0_1px_rgb(0_0_0/0.15)]" />
          </div>
          {photos.length > 0 ? <Photos key={item.id} photos={photos} name={name} t={t} /> : <div className="h-14" />}

          <div className="space-y-5 px-5 pt-4 pb-8">
            <div>
              <h2 id="menu-item-name" className="pe-10 font-display text-2xl leading-tight text-[#124234]">
                {name}
              </h2>
              {!item.variants.length && price.now != null && (
                <p className="mt-1 text-[15px] tabular-nums">
                  {price.was != null && (
                    <>
                      <s className="text-[#1d2a24]/50">{money(price.was, lang)}</s>{" "}
                    </>
                  )}
                  {money(price.now, lang)}
                  {price.was != null && <span className="ms-2 rounded-full bg-[#b8892f]/15 px-2 py-0.5 text-xs text-[#7a5a17]">{t.offer}</span>}
                </p>
              )}
              {status && <p className="mt-2 inline-block rounded-full bg-[#9a3412] px-2.5 py-0.5 text-xs font-semibold text-white">{status}</p>}
              {(long || short) && <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-[#1d2a24]/80">{long || short}</p>}
            </div>

            {item.variants.length > 0 && (
              <section aria-label={t.sizes}>
                <h3 className="text-xs font-semibold tracking-wide text-[#1d2a24]/55 uppercase">{t.sizes}</h3>
                <ul className="mt-1 divide-y divide-[#124234]/10">
                  {item.variants.map((v) => (
                    <li key={v.label} className="flex items-baseline gap-3 py-2 text-[15px]">
                      <span className="min-w-0 flex-1">{pick(lang, v.label, v.labelAm)}</span>
                      {v.calories != null && <span className="shrink-0 text-xs text-[#1d2a24]/55 tabular-nums">{t.kcal(v.calories)}</span>}
                      <span className="w-20 shrink-0 text-end tabular-nums">{money(v.price, lang)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {item.optionGroups.map((g) => (
              <section key={g.id}>
                <h3 className="flex items-baseline gap-2 text-xs font-semibold tracking-wide text-[#1d2a24]/55 uppercase">
                  {pick(lang, g.name, g.nameAm)}
                  <span className="font-normal tracking-normal normal-case">{groupHint(g, t)}</span>
                </h3>
                <ul className="mt-1 divide-y divide-[#124234]/10">
                  {g.choices.map((c) => (
                    <li key={c.label} className="flex items-baseline gap-3 py-2 text-[15px]">
                      <span className="min-w-0 flex-1">{pick(lang, c.label, c.labelAm)}</span>
                      {c.priceDelta !== 0 && (
                        <span className="shrink-0 text-[#1d2a24]/70 tabular-nums">
                          {c.priceDelta > 0 ? "+" : "−"}
                          {money(Math.abs(c.priceDelta), lang)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {item.allergens.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold tracking-wide text-[#1d2a24]/55 uppercase">{t.contains}</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {item.allergens.map((k) => {
                    const Icon = ALLERGEN_ICONS[k];
                    return (
                      <li key={k} className="flex items-center gap-1.5 rounded-full border border-[#9a3412]/35 px-2.5 py-1 text-sm text-[#7c2d12]">
                        {Icon && <Icon className="size-4" aria-hidden />}
                        {labelOf(ALLERGENS, k, lang)}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {(labels.length > 0 || spice > 0) && (
              <ul className="flex flex-wrap gap-1.5">
                {labels.map((l) => (
                  <li key={l.key} className="rounded-full border border-[#b8892f]/50 px-2.5 py-1 text-sm text-[#7a5a17]">
                    {lang === "am" ? l.am : l.label}
                  </li>
                ))}
                {spice > 0 && (
                  <li className="flex items-center gap-1 rounded-full border border-[#9a3412]/35 px-2.5 py-1 text-sm text-[#7c2d12]">
                    <span className="flex" aria-hidden>
                      {Array.from({ length: spice }, (_, k) => (
                        <Flame key={k} className="size-4" />
                      ))}
                    </span>
                    {labelOf(SPICE_LEVELS, String(spice), lang)}
                  </li>
                )}
              </ul>
            )}

            {(facts.length > 0 || item.prepMinutes != null || item.hours || item.origin) && (
              <div className="space-y-1.5 text-sm text-[#1d2a24]/75">
                {facts.length > 0 && <p>{facts.join(" · ")}</p>}
                {item.hours && <p>{t.served(hoursText(item.hours, lang))}</p>}
                {item.prepMinutes != null && (
                  <p className="flex items-center gap-1.5">
                    <Clock className="size-4" aria-hidden />
                    {t.ready(item.prepMinutes)}
                  </p>
                )}
                {item.origin && (
                  <p>
                    {t.origin}{" "}
                    <Link href={`/${lang}/origins/${item.origin.slug}`} prefetch={false} className="inline-flex items-center font-medium text-[#124234] underline underline-offset-2">
                      {pick(lang, item.origin.name, item.origin.nameAm)}
                      <ChevronRight className="size-4" aria-hidden />
                    </Link>
                  </p>
                )}
              </div>
            )}

            {pairs.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold tracking-wide text-[#1d2a24]/55 uppercase">{t.pairs}</h3>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {pairs.map((p) => {
                    const pp = priceOf(p, today);
                    return (
                      <li key={p.id}>
                        <Link
                          href={menuHref(lang, p.id)}
                          prefetch={false}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                            e.preventDefault();
                            onOpen(p.id);
                          }}
                          className="flex items-center gap-3 rounded-lg border border-[#124234]/12 p-2 focus-visible:outline-2 focus-visible:outline-[#124234]"
                        >
                          {p.photo ? (
                            // eslint-disable-next-line @next/next/no-img-element -- small menu photo, sized by Cloudinary
                            <img {...crop(p.photo, 48, 48)} alt="" width={48} height={48} loading="lazy" decoding="async" className="size-12 shrink-0 rounded-md bg-[#124234]/8 object-cover" />
                          ) : (
                            <span className="size-12 shrink-0 rounded-md bg-[#124234]/8" />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{pick(lang, p.name, p.nameAm)}</span>
                            {pp.now != null && <span className="block text-sm text-[#1d2a24]/60 tabular-nums">{pp.from ? t.from(money(pp.now, lang)) : money(pp.now, lang)}</span>}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Photos side by side; swipe (or scroll) between them. */
function Photos({ photos, name, t }: { photos: string[]; name: string; t: Words }) {
  const [at, setAt] = useState(0);
  return (
    <div className="relative">
      <div
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => {
          const el = e.currentTarget;
          const k = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
          if (k !== at) setAt(k);
        }}
        tabIndex={photos.length > 1 ? 0 : undefined}
        role={photos.length > 1 ? "group" : undefined}
        aria-label={photos.length > 1 ? t.photo(at + 1, photos.length) : undefined}
      >
        {photos.map((p, k) => (
          // eslint-disable-next-line @next/next/no-img-element -- sized by Cloudinary
          <img
            key={p}
            {...wide(p, 4 / 3, [480, 800, 1200])}
            sizes="(min-width: 640px) 512px, 100vw"
            alt={k === 0 ? name : ""}
            width={800}
            height={600}
            loading={k === 0 ? "eager" : "lazy"}
            decoding="async"
            className="aspect-[4/3] w-full shrink-0 snap-center bg-[#124234]/8 object-cover"
          />
        ))}
      </div>
      {photos.length > 1 && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
          {photos.map((p, k) => (
            <span key={p} className={k === at ? "size-1.5 rounded-full bg-white shadow" : "size-1.5 rounded-full bg-white/55 shadow"} />
          ))}
        </div>
      )}
    </div>
  );
}
