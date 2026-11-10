import { Img } from "@/components/site/img";
import { Rich, TextLink } from "@/components/site/parts";
import "./about.css";

export function QualityControl({
  label,
  title,
  body,
  steps,
  photo,
  link,
}: {
  label: string;
  title: string;
  body: string;
  steps: { title: string; body: string }[];
  photo: string;
  link: { href: string; label: string };
}) {
  return (
    <section className="bg-cream" aria-labelledby="about-qc">
      <div className="wrap py-14 md:py-20">
        <div className="grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <div className="section-rule reveal">
              <p className="eyebrow">{label}</p>
            </div>
            <h2 id="about-qc" className="reveal mt-8 font-display text-display-md text-balance">
              <Rich text={title} />
            </h2>
            <p className="reveal mt-6 max-w-md leading-relaxed text-ink-soft">{body}</p>
            <TextLink to={link.href} className="reveal mt-8">
              {link.label}
            </TextLink>
          </div>
          <ol className="grid gap-x-10 sm:grid-cols-2 md:col-span-7 md:col-start-6">
            {steps.map((s, i) => (
              <li key={s.title} className="reveal grid grid-cols-[3.25rem_1fr] gap-x-3 border-t border-ink/40 pt-5 pb-8">
                <span className="num about-gold font-display text-[2.4rem] leading-none">{i + 1}</span>
                <div>
                  <h3 className="font-display text-[1.5rem] leading-tight">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="reveal-img photo mt-6 aspect-[16/9] md:mt-10 md:aspect-[21/8]">
          <Img src={photo} fill sizes="(min-width: 1472px) 88rem, 92vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}
