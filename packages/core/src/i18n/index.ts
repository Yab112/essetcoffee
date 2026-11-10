import type { Dictionary } from "./dictionaries/en";
import type { Locale } from "./config";

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en").then((m) => m.default),
  ar: () => import("./dictionaries/ar").then((m) => m.default),
  zh: () => import("./dictionaries/zh").then((m) => m.default),
  am: () => import("./dictionaries/am").then((m) => m.default),
};

/** The translation file only (the admin uses it as the starting point). */
export async function getBaseDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}

/** Fill "{n} lots" style templates. */
export function fmt(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
}

export type { Dictionary };
export * from "./config";
