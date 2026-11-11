"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Flame, Search, X } from "lucide-react";
import { BrandLogo } from "@eset/ui/brand";
import { DIET_TAGS, LABEL_TAGS, spiceOf } from "@eset/core/menu-format";
import { cafeNow, hoursText, inSeason, isOpen, nextOpenText, servedNow } from "@eset/core/menu-time";
import type { PublicMenuItem, PublicMenuSection, PublicMenuSettings } from "@eset/core/types/menu";
import { ItemSheet } from "./item-sheet";
import { crop, FILTERS, matches, menuHref, money, pick, priceOf, T, wide, type Lang, type Words } from "./text";

// The guest menu. The server sends the whole menu in both languages, so
// search, filters, the language switch and opening an item need no request.
// Without JavaScript the list is still complete: rows and the language switch
// are links (/menu?lang=…&item=…) that the server answers with the same page.

const BADGES = [...LABEL_TAGS, ...DIET_TAGS];

/** The current minute, for "is this served now?". Null on the server: the page is cached. */
const everyMinute = (tick: () => void) => {
  const id = setInterval(tick, 20_000);
  return () => clearInterval(id);
};
const thisMinute = () => Math.floor(Date.now() / 60_000);
const noMinute = () => null;

const plainClick = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/** Our own history entries (an item opened from the list), so closing can go back. */
const SHEET_STATE = { menuSheet: true };
const ownEntry = () => !!(window.history.state as { menuSheet?: boolean } | null)?.menuSheet;

export function MenuView({
  menu,
  settings,
  lang: firstLang,
  itemId,
  day,
}: {
  menu: PublicMenuSection[];
  settings: PublicMenuSettings;
  lang: Lang;
  itemId: string | null;
  /** The café's date when the page was built. */
  day: string;
}) {
  const [lang, setLang] = useState<Lang>(firstLang);
  const [openId, setOpenId] = useState<string | null>(itemId);
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const t = T[lang];

  const minute = useSyncExternalStore<number | null>(everyMinute, thisMinute, noMinute);
  const now = useMemo(() => (minute == null ? null : cafeNow(minute * 60_000)), [minute]);
  const today = now?.date ?? day;

  // ---------- The address follows the open item and the language
  const langRef = useRef(lang);
  const openRef = useRef(openId);
  useEffect(() => {
    langRef.current = lang;
    openRef.current = openId;
  }, [lang, openId]);

  /** The row that opened the sheet: focus returns to it on close. */
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (openId) return;
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
    opener.current = null;
  }, [openId]);

  const open = useCallback((id: string) => {
    const url = menuHref(langRef.current, id);
    if (!openRef.current) opener.current = document.activeElement as HTMLElement | null;
    if (openRef.current) window.history.replaceState(ownEntry() ? SHEET_STATE : null, "", url);
    else window.history.pushState(SHEET_STATE, "", url);
    setOpenId(id);
  }, []);

  const close = useCallback(() => {
    // opened from the list: Back closes it. Opened by a link from elsewhere: stay on the menu.
    if (ownEntry()) return window.history.back();
    window.history.replaceState(null, "", menuHref(langRef.current));
    setOpenId(null);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const p = new URLSearchParams(window.location.search);
      setOpenId(p.get("item"));
      setLang(p.get("lang") === "am" ? "am" : "en");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function switchLang(next: Lang) {
    window.history.replaceState(ownEntry() ? SHEET_STATE : null, "", menuHref(next, openId));
    setLang(next);
  }

  // ---------- What is shown
  const sections = useMemo(
    () =>
      menu
        .map((s) => {
          const text = `${s.name} ${s.nameAm ?? ""}`;
          return { ...s, items: s.items.filter((i) => inSeason(i, today) && matches(i, text, q, filters)) };
        })
        .filter((s) => s.items.length > 0),
    [menu, today, q, filters],
  );
  const byId = useMemo(() => new Map(menu.flatMap((s) => s.items.map((i) => [i.id, { item: i, section: s }] as const))), [menu]);
  const popular = useMemo(() => sections.flatMap((s) => s.items.filter((i) => i.featured)), [sections]);
  const narrowed = q.trim() !== "" || filters.length > 0;

  /** "Sold out", "Available from 7:00", or null. */
  const statusOf = (section: PublicMenuSection, item: PublicMenuItem) => {
    if (!item.available) return t.soldOut;
    if (!now) return null;
    const s = servedNow(section, item, now);
    return s.open ? null : s.next ? t.available(nextOpenText(s.next, lang)) : t.notNow;
  };

  // ---------- Section tabs follow the scroll
  const [active, setActive] = useState<string | null>(null);
  const tabs = useRef<HTMLElement>(null);
  const ids = sections.map((s) => s.id).join(",");
  useEffect(() => {
    if (!ids) return;
    let frame = 0;
    // the current section is the last one whose top has passed under the sticky tabs
    const find = () => {
      frame = 0;
      let at: string | null = null;
      for (const id of ids.split(",")) {
        const el = document.getElementById(`s-${id}`);
        if (el && el.getBoundingClientRect().top <= 96) at = id;
      }
      // a short last section never reaches the top: the end of the page counts
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) at = ids.split(",").at(-1) ?? at;
      setActive(at);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(find);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ids]);
  const current = active && sections.some((s) => s.id === active) ? active : sections[0]?.id;
  useEffect(() => {
    const nav = tabs.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !tab) return;
    nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [current]);

  const opened = openId ? byId.get(openId) : undefined;

  return (
    <div lang={lang} className="min-h-dvh bg-[#fbf8f3] font-sans text-[#1d2a24]">
      {/* without JavaScript, search and filters can't work: leave them out */}
      <noscript>
        <style>{".menu-js{display:none}"}</style>
      </noscript>

      <div inert={!!opened} className="mx-auto max-w-3xl pb-16">
        <header className="px-4 pt-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-10 text-[#124234]" />
            <h1 className="sr-only">{t.menu}</h1>
            <nav aria-label={t.language} className="ms-auto flex overflow-hidden rounded-full border border-[#124234]/20 text-sm">
              {(["en", "am"] as const).map((l) => (
                <Link
                  key={l}
                  href={menuHref(l, openId)}
                  prefetch={false}
                  replace
                  lang={l}
                  aria-current={l === lang ? "true" : undefined}
                  onClick={(e) => {
                    if (!plainClick(e)) return;
                    e.preventDefault();
                    switchLang(l);
                  }}
                  className={l === lang ? "bg-[#124234] px-3.5 py-2 text-white" : "px-3.5 py-2 text-[#124234]"}
                >
                  {l === "en" ? "English" : "አማርኛ"}
                </Link>
              ))}
            </nav>
          </div>

          {menu.length > 0 && (
            <div className="menu-js mt-4">
              <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#1d2a24]/45" aria-hidden />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t.search}
                  aria-label={t.search}
                  enterKeyHint="search"
                  autoComplete="off"
                  className="h-11 w-full rounded-full border border-[#124234]/15 bg-white ps-10 pe-11 text-base outline-none placeholder:text-[#1d2a24]/45 focus-visible:border-[#124234] focus-visible:ring-2 focus-visible:ring-[#124234]/20 [&::-webkit-search-cancel-button]:hidden"
                />
                {q && (
                  <button type="button" onClick={() => setQ("")} aria-label={t.clear} className="absolute end-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-[#1d2a24]/60">
                    <X className="size-4.5" aria-hidden />
                  </button>
                )}
              </form>
              <div role="group" aria-label={t.filters} className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {FILTERS.map((f) => {
                  const on = filters.includes(f.key);
                  return (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setFilters((list) => (on ? list.filter((k) => k !== f.key) : [...list, f.key]))}
                      className={
                        on
                          ? "h-9 shrink-0 rounded-full border border-[#124234] bg-[#124234] px-3.5 text-sm whitespace-nowrap text-white"
                          : "h-9 shrink-0 rounded-full border border-[#124234]/20 bg-white px-3.5 text-sm whitespace-nowrap text-[#124234]"
                      }
                    >
                      {lang === "am" ? f.am : f.en}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {sections.length > 1 && (
          <nav
            ref={tabs}
            aria-label={t.menu}
            className="sticky top-0 z-10 mt-3 flex gap-1 overflow-x-auto border-b border-[#124234]/10 bg-[#fbf8f3]/95 px-3 backdrop-blur [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#s-${s.id}`}
                aria-current={s.id === current ? "true" : undefined}
                onClick={(e) => {
                  if (!plainClick(e)) return;
                  e.preventDefault();
                  document.getElementById(`s-${s.id}`)?.scrollIntoView();
                }}
                className={
                  s.id === current
                    ? "shrink-0 border-b-2 border-[#124234] px-2.5 py-3 text-sm font-medium whitespace-nowrap text-[#124234]"
                    : "shrink-0 border-b-2 border-transparent px-2.5 py-3 text-sm whitespace-nowrap text-[#1d2a24]/65"
                }
              >
                {pick(lang, s.name, s.nameAm)}
              </a>
            ))}
          </nav>
        )}

        {menu.length === 0 ? (
          <p className="px-4 py-24 text-center text-[#1d2a24]/60">{t.empty}</p>
        ) : sections.length === 0 ? (
          <div className="px-4 py-20 text-center">
            <p className="text-[#1d2a24]/60">{t.noMatch}</p>
            {narrowed && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setFilters([]);
                }}
                className="mt-4 h-10 rounded-full border border-[#124234]/25 px-4 text-sm text-[#124234]"
              >
                {t.reset}
              </button>
            )}
          </div>
        ) : (
          <>
            {popular.length > 0 && !narrowed && (
              <section aria-labelledby="menu-popular" className="pt-6">
                <h2 id="menu-popular" className="px-4 text-xs font-semibold tracking-wide text-[#1d2a24]/55 uppercase">
                  {t.popular}
                </h2>
                <ul className="mt-2.5 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {popular.map((i) => (
                    <li key={i.id} className="w-36 shrink-0">
                      <ItemLink item={i} lang={lang} onOpen={open} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124234]">
                        <Photo item={i} size={144} className={i.available ? "size-36 rounded-lg" : "size-36 rounded-lg opacity-55"} />
                        <span className="mt-1.5 block truncate text-sm">{pick(lang, i.name, i.nameAm)}</span>
                        <Price item={i} lang={lang} t={t} today={today} className="block text-sm text-[#1d2a24]/65" />
                      </ItemLink>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {sections.map((s) => {
              const closed = now && s.hours && !isOpen(s.hours, now) ? servedNow(s, null, now) : null;
              // one or two featured items with a photo lead the section as larger cards
              const lead = narrowed ? [] : s.items.filter((i) => i.featured && i.photo).slice(0, 2);
              const rows = s.items.filter((i) => !lead.includes(i));
              return (
                <section key={s.id} id={`s-${s.id}`} aria-labelledby={`h-${s.id}`} className="scroll-mt-14 px-4 pt-8">
                  {s.photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- sized by Cloudinary
                    <img
                      {...wide(s.photo, 3, [480, 768, 1200, 1536])}
                      sizes="(min-width: 768px) 736px, 100vw"
                      alt=""
                      width={768}
                      height={256}
                      loading="lazy"
                      decoding="async"
                      className="mb-4 aspect-[3/1] w-full rounded-lg bg-[#124234]/8 object-cover"
                    />
                  )}
                  <h2 id={`h-${s.id}`} className="font-display text-2xl text-[#124234]">
                    {pick(lang, s.name, s.nameAm)}
                  </h2>
                  {(s.note || s.noteAm) && <p className="mt-1 text-sm text-[#1d2a24]/65">{pick(lang, s.note, s.noteAm)}</p>}
                  {s.hours && (
                    <p className={closed ? "mt-1 text-sm text-[#9a3412]" : "mt-1 text-sm text-[#1d2a24]/65"}>
                      {closed ? (closed.next ? t.available(nextOpenText(closed.next, lang)) : t.notNow) : t.served(hoursText(s.hours, lang))}
                    </p>
                  )}

                  {lead.length > 0 && (
                    <ul className={lead.length > 1 ? "mt-4 grid grid-cols-2 gap-3" : "mt-4 grid gap-3 md:grid-cols-2"}>
                      {lead.map((i) => (
                        <li key={i.id}>
                          <LeadCard item={i} lang={lang} t={t} today={today} status={closed && i.available ? null : statusOf(s, i)} dim={!!closed} single={lead.length === 1} onOpen={open} />
                        </li>
                      ))}
                    </ul>
                  )}
                  <ul className="mt-1 md:grid md:grid-cols-2 md:gap-x-10">
                    {rows.map((i) => (
                      <li key={i.id} className="border-b border-[#124234]/10">
                        <Row item={i} lang={lang} t={t} today={today} status={closed && i.available ? null : statusOf(s, i)} dim={!!closed} onOpen={open} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}

        <footer className="mt-12 px-4 text-center">
          {(settings.footerNote || settings.footerNoteAm) && <p className="mx-auto mb-2 max-w-md text-sm whitespace-pre-line text-[#1d2a24]/70">{pick(lang, settings.footerNote, settings.footerNoteAm)}</p>}
          <p className="text-xs text-[#1d2a24]/55">{t.prices}</p>
          <Link href="/feedback" prefetch={false} className="mt-5 inline-block rounded-full bg-[#124234] px-5 py-3 text-sm font-semibold text-white">
            {t.feedback}
          </Link>
        </footer>
      </div>

      {opened && (
        <ItemSheet
          item={opened.item}
          pairs={opened.item.pairingIds.flatMap((id) => {
            const p = byId.get(id)?.item;
            return p && inSeason(p, today) ? [p] : [];
          })}
          lang={lang}
          t={t}
          today={today}
          status={statusOf(opened.section, opened.item)}
          onClose={close}
          onOpen={open}
        />
      )}
    </div>
  );
}

// ---------- Pieces

type ItemProps = { item: PublicMenuItem; lang: Lang; t: Words; today: string; status: string | null; onOpen: (id: string) => void };

/** A link to the item's own address; with JavaScript it opens the sheet in place. */
function ItemLink({ item, lang, onOpen, className, children }: { item: PublicMenuItem; lang: Lang; onOpen: (id: string) => void; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={menuHref(lang, item.id)}
      prefetch={false}
      scroll={false}
      onClick={(e) => {
        if (!plainClick(e)) return;
        e.preventDefault();
        onOpen(item.id);
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

/** Quiet, same weight as the text: "60 Br", "from 60 Br", or the old price struck through and the offer. */
function Price({ item, lang, t, today, className }: { item: PublicMenuItem; lang: Lang; t: Words; today: string; className?: string }) {
  const p = priceOf(item, today);
  if (p.now == null) return null;
  return (
    <span className={`tabular-nums ${className ?? ""}`}>
      {p.was != null && (
        <>
          <s className="opacity-60">{money(p.was, lang)}</s>{" "}
        </>
      )}
      {p.from ? t.from(money(p.now, lang)) : money(p.now, lang)}
    </span>
  );
}

function Photo({ item, size, className }: { item: PublicMenuItem; size: number; className: string }) {
  if (!item.photo) return <span aria-hidden className={`block shrink-0 bg-[#124234]/8 ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element -- small menu photo, sized by Cloudinary
  return <img {...crop(item.photo, size, size)} alt="" width={size} height={size} loading="lazy" decoding="async" className={`shrink-0 bg-[#124234]/8 object-cover ${className}`} />;
}

function Badges({ item, lang, t, today, status }: Omit<ItemProps, "onOpen">) {
  const spice = spiceOf(item);
  const offer = priceOf(item, today).was != null;
  const tags = BADGES.filter((b) => item.tags.includes(b.key));
  if (!status && !offer && !tags.length && !spice) return null;
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {status && <span className={item.available ? "rounded-full border border-[#9a3412]/40 px-2 py-0.5 text-xs text-[#9a3412]" : "rounded-full bg-[#9a3412] px-2 py-0.5 text-xs font-semibold text-white"}>{status}</span>}
      {offer && <span className="rounded-full bg-[#b8892f]/15 px-2 py-0.5 text-xs text-[#7a5a17]">{t.offer}</span>}
      {tags.map((b) => (
        <span key={b.key} className="rounded-full border border-[#b8892f]/50 px-2 py-0.5 text-xs text-[#7a5a17]">
          {lang === "am" ? b.am : b.label}
        </span>
      ))}
      {spice > 0 && (
        <span className="flex text-[#9a3412]" aria-hidden>
          {Array.from({ length: spice }, (_, k) => (
            <Flame key={k} className="size-3.5" />
          ))}
        </span>
      )}
    </span>
  );
}

const Row = memo(function Row({ item, lang, t, today, status, dim, onOpen }: ItemProps & { dim: boolean }) {
  const desc = pick(lang, item.description, item.descriptionAm);
  const faded = !!status || dim;
  return (
    <ItemLink item={item} lang={lang} onOpen={onOpen} className="flex gap-3 py-3.5 focus-visible:outline-2 focus-visible:outline-[#124234]">
      <span className="min-w-0 flex-1">
        {/* only the text is dimmed, so "Sold out" stays easy to read */}
        <span className={faded ? "block opacity-60" : "block"}>
          <span role="heading" aria-level={3} className="block font-medium">
            {pick(lang, item.name, item.nameAm)}
          </span>
          {desc && <span className="mt-0.5 line-clamp-2 text-sm text-[#1d2a24]/65">{desc}</span>}
          <Price item={item} lang={lang} t={t} today={today} className="mt-1 block text-[15px]" />
        </span>
        <Badges item={item} lang={lang} t={t} today={today} status={status} />
      </span>
      {item.photo && <Photo item={item} size={76} className={faded ? "size-19 rounded-md opacity-60" : "size-19 rounded-md"} />}
    </ItemLink>
  );
});

function LeadCard({ item, lang, t, today, status, dim, single, onOpen }: ItemProps & { dim: boolean; single: boolean }) {
  const desc = pick(lang, item.description, item.descriptionAm);
  return (
    <ItemLink item={item} lang={lang} onOpen={onOpen} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124234]">
      {/* eslint-disable-next-line @next/next/no-img-element -- sized by Cloudinary */}
      <img
        {...wide(item.photo!, single ? 16 / 9 : 4 / 3, single ? [480, 768, 1200] : [240, 400, 600, 800])}
        sizes={single ? "(min-width: 768px) 362px, 100vw" : "(min-width: 768px) 362px, 50vw"}
        alt=""
        width={single ? 768 : 400}
        height={single ? 432 : 300}
        loading="lazy"
        decoding="async"
        className={`w-full rounded-lg bg-[#124234]/8 object-cover ${single ? "aspect-[16/9]" : "aspect-[4/3]"} ${status || dim ? "opacity-60" : ""}`}
      />
      <span role="heading" aria-level={3} className="mt-2 block font-medium">
        {pick(lang, item.name, item.nameAm)}
      </span>
      {desc && <span className="mt-0.5 line-clamp-2 text-sm text-[#1d2a24]/65">{desc}</span>}
      <Price item={item} lang={lang} t={t} today={today} className="mt-1 block text-[15px]" />
      <Badges item={item} lang={lang} t={t} today={today} status={status} />
    </ItemLink>
  );
}
