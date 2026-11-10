import { Rich } from "@/components/site/parts";
import { safeHref } from "./rows";

export type Licence = { name: string; issuer: string; number: string; validUntil: string; pdf: string };

/** A plain ruled register. Renders nothing until the owner fills a row in the admin. */
export function Licences({
  label,
  title,
  rows,
  cols,
}: {
  label: string;
  title: string;
  rows: Licence[];
  cols: { name: string; issuer: string; number: string; valid: string; doc: string; pdf: string };
}) {
  if (!rows.length) return null;
  const anyPdf = rows.some((r) => safeHref(r.pdf));
  return (
    <section className="bg-mist py-14 md:py-20" aria-labelledby="about-licences">
      <div className="wrap">
        <div className="section-rule reveal">
          <p className="eyebrow">{label}</p>
        </div>
        <h2 id="about-licences" className="reveal mt-8 max-w-3xl font-display text-display-md text-balance">
          <Rich text={title} />
        </h2>
        <div className="reveal mt-10 overflow-x-auto md:mt-12">
          <table className="w-full min-w-[40rem] border-collapse">
            <thead>
              <tr className="border-b border-ink/60 text-sm text-ink-mute">
                <th scope="col" className="py-3 pe-6 text-start font-medium">{cols.name}</th>
                <th scope="col" className="py-3 pe-6 text-start font-medium">{cols.issuer}</th>
                <th scope="col" className="py-3 pe-6 text-start font-medium">{cols.number}</th>
                <th scope="col" className="py-3 pe-6 text-start font-medium">{cols.valid}</th>
                {anyPdf && <th scope="col" className="py-3 text-start font-medium">{cols.doc}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const pdf = safeHref(r.pdf);
                return (
                  <tr key={i} className="border-b border-line align-baseline">
                    <th scope="row" className="py-4 pe-6 text-start font-display text-xl font-normal">{r.name}</th>
                    <td className="py-4 pe-6 text-ink-soft">{r.issuer}</td>
                    <td className="num py-4 pe-6 text-ink-soft" dir="ltr">{r.number}</td>
                    <td className="num py-4 pe-6 text-ink-soft">{r.validUntil}</td>
                    {anyPdf && (
                      <td className="py-4">
                        {pdf && (
                          <a href={pdf} target="_blank" rel="noopener noreferrer" className="link-static inline-block py-1 text-sm font-semibold">
                            {cols.pdf}
                            <span className="sr-only"> · {r.name}</span>
                          </a>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
