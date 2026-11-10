// Owner-filled lists on the About page (timeline, stations, licences) live in
// the dictionary as empty rows, edited in Admin → Website → Page text → About.
// A row filled only in English still shows in every language (names, numbers
// and dates rarely need translating); a row with no `required` text is hidden.

export function filledRows<T extends Record<string, string>>(rows: T[], english: T[], required: keyof T): T[] {
  return rows
    .map((row, i) => {
      const en = english[i];
      const out = { ...row };
      for (const k of Object.keys(out) as (keyof T)[]) {
        const v = (row[k] ?? "").trim();
        out[k] = (v || (en?.[k] ?? "").trim()) as T[keyof T];
      }
      return out;
    })
    .filter((r) => r[required]);
}

/** Only links the admin could have meant: uploaded files or full web addresses. */
export const safeHref = (url: string) => (/^(https?:\/\/|\/(?!\/))/.test(url) ? url : "");
