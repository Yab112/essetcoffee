import "server-only";
import { notFound } from "next/navigation";
import { applyCopy, getCopyOverrides } from "@/lib/content/copy";
import type { Dictionary } from "./dictionaries/en";
import { isLocale, type Locale } from "./config";

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en").then((m) => m.default),
  ar: () => import("./dictionaries/ar").then((m) => m.default),
  zh: () => import("./dictionaries/zh").then((m) => m.default),
  am: () => import("./dictionaries/am").then((m) => m.default),
};

/** The site text for `locale`: the translation file, with any text edited in the admin on top. */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const [base, overrides] = await Promise.all([loaders[locale](), getCopyOverrides()]);
  return applyCopy(base, overrides, locale);
}

/** The translation file only (the admin uses it as the starting point). */
export async function getBaseDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}

/** Resolve the `[lang]` param or 404. */
export async function resolveLocale(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

/** Fill "{n} lots" style templates. */
export function fmt(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
}

export type { Dictionary };
export * from "./config";
