import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo } from "@/components/brand";
import { getPublicMenu } from "@/lib/data/menu";
import { MENU_TAGS, priceText } from "@eset/shared/menu-format";

// The guest menu: what the table QR code opens (Admin → Café → Menu QR code).
// Phone first, English or Amharic (?lang=am). Cached, and refreshed on every
// admin save, so "sold out" switched in the admin shows at once.

export const metadata = { title: "Menu", description: "Our café menu." };

type Lang = "en" | "am";

const T = {
  en: { menu: "Menu", soldOut: "Sold out", empty: "The menu will be here soon.", feedback: "Tell us about your visit", prices: "Prices in Ethiopian Birr." },
  am: { menu: "ሜኑ", soldOut: "አልቋል", empty: "ሜኑው በቅርቡ ይቀርባል።", feedback: "ስለ ጉብኝትዎ ይንገሩን", prices: "ዋጋዎች በኢትዮጵያ ብር።" },
};

export default function MenuPage({ searchParams }: PageProps<"/menu">) {
  return (
    <div className="min-h-dvh bg-[#fbf8f3] font-sans text-[#1d2a24]">
      <Suspense fallback={<MenuSkeleton />}>
        <Menu searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Menu({ searchParams }: { searchParams: PageProps<"/menu">["searchParams"] }) {
  const lang: Lang = (await searchParams).lang === "am" ? "am" : "en";
  const t = T[lang];
  const menu = await getPublicMenu();
  const pick = (en: string | null, am: string | null) => (lang === "am" && am ? am : en);

  return (
    <div lang={lang} className="mx-auto max-w-2xl pb-16">
      <header className="sticky top-0 z-10 border-b border-[#124234]/10 bg-[#fbf8f3]/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 pt-4 pb-3">
          <BrandLogo className="h-10 text-[#124234]" />
          <h1 className="sr-only">{t.menu}</h1>
          <nav aria-label="Language" className="ms-auto flex overflow-hidden rounded-full border border-[#124234]/20 text-sm">
            {(["en", "am"] as const).map((l) => (
              <Link
                key={l}
                href={l === "en" ? "/menu" : "/menu?lang=am"}
                aria-current={l === lang ? "true" : undefined}
                className={l === lang ? "bg-[#124234] px-3 py-1.5 text-white" : "px-3 py-1.5 text-[#124234]"}
                replace
              >
                {l === "en" ? "English" : "አማርኛ"}
              </Link>
            ))}
          </nav>
        </div>
        {menu.length > 1 && (
          <nav aria-label={t.menu} className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
            {menu.map((s) => (
              <a key={s.id} href={`#s-${s.id}`} className="shrink-0 rounded-full bg-[#124234]/8 px-3 py-1 text-sm whitespace-nowrap text-[#124234]">
                {pick(s.name, s.nameAm)}
              </a>
            ))}
          </nav>
        )}
      </header>

      {menu.length === 0 ? (
        <p className="px-4 py-24 text-center text-[#1d2a24]/60">{t.empty}</p>
      ) : (
        menu.map((s) => (
          <section key={s.id} id={`s-${s.id}`} className="scroll-mt-28 px-4 pt-8">
            <h2 className="font-display text-2xl text-[#124234]">{pick(s.name, s.nameAm)}</h2>
            {s.note && <p className="mt-1 text-sm text-[#1d2a24]/60">{s.note}</p>}
            <ul className="mt-3 divide-y divide-[#124234]/10">
              {s.items.map((i) => {
                const desc = pick(i.description, i.descriptionAm);
                return (
                  <li key={i.id} className={i.available ? "flex gap-3 py-4" : "flex gap-3 py-4 opacity-55"}>
                    {i.photo && (
                      // eslint-disable-next-line @next/next/no-img-element -- small menu photo, Cloudinary-sized
                      <img
                        src={i.photo.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_fill,w_160,h_160/")}
                        alt=""
                        width={80}
                        height={80}
                        loading="lazy"
                        className="size-20 shrink-0 rounded-md object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-3">
                        <h3 className="font-semibold">{pick(i.name, i.nameAm)}</h3>
                        <span className="ms-auto shrink-0 font-semibold whitespace-nowrap text-[#124234] tabular-nums">
                          {i.variants.length ? "" : priceText(i)}
                        </span>
                      </div>
                      {desc && <p className="mt-0.5 text-sm text-[#1d2a24]/70">{desc}</p>}
                      {i.variants.length > 0 && (
                        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-[#124234] tabular-nums">
                          {priceText(i)
                            .split(" · ")
                            .map((v) => (
                              <span key={v}>{v}</span>
                            ))}
                        </p>
                      )}
                      {(i.tags.length > 0 || !i.available) && (
                        <p className="mt-1.5 flex flex-wrap gap-1.5">
                          {!i.available && <span className="rounded-full bg-[#9a3412] px-2 py-0.5 text-xs font-semibold text-white">{t.soldOut}</span>}
                          {i.tags.map((k) => {
                            const tag = MENU_TAGS.find((m) => m.key === k);
                            return tag ? (
                              <span key={k} className="rounded-full border border-[#b8892f]/50 px-2 py-0.5 text-xs text-[#7a5a17]">
                                {lang === "am" ? tag.am : tag.label}
                              </span>
                            ) : null;
                          })}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      <footer className="mt-10 px-4 text-center">
        <p className="text-xs text-[#1d2a24]/50">{t.prices}</p>
        <Link href="/feedback" className="mt-4 inline-block rounded-full bg-[#124234] px-5 py-2.5 text-sm font-semibold text-white">
          {t.feedback}
        </Link>
      </footer>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse px-4 pt-6">
      <div className="h-10 w-32 rounded bg-[#124234]/10" />
      {[0, 1, 2].map((k) => (
        <div key={k} className="mt-10 space-y-4">
          <div className="h-6 w-40 rounded bg-[#124234]/10" />
          {[0, 1, 2].map((j) => (
            <div key={j} className="h-12 rounded bg-[#124234]/5" />
          ))}
        </div>
      ))}
    </div>
  );
}
