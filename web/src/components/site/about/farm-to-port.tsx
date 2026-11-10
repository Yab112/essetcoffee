import { Img } from "@/components/site/img";
import { Rich } from "@/components/site/parts";
import { RouteMap } from "./route-map";
import { RouteMotion } from "./route-motion";

export type Station = { name: string; place: string; process: string };

export function FarmToPort({
  label,
  title,
  body,
  map,
  steps,
  photos,
  stations,
  stationLabels,
}: {
  label: string;
  title: string;
  body: string;
  map: React.ComponentProps<typeof RouteMap>;
  steps: { title: string; body: string }[];
  photos: [string, string];
  stations: Station[];
  stationLabels: { title: string; name: string; place: string; process: string };
}) {
  return (
    <section className="py-14 md:py-20" aria-labelledby="about-farm">
      <div className="wrap">
        <div className="section-rule reveal">
          <p className="eyebrow">{label}</p>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-12 md:items-end md:gap-8">
          <h2 id="about-farm" className="reveal font-display text-display-md text-balance md:col-span-7">
            <Rich text={title} />
          </h2>
          <p className="reveal leading-relaxed text-ink-soft md:col-span-4 md:col-start-9">{body}</p>
        </div>

        {/* Phones: map, then the numbered steps it lights up, then the photos. */}
        <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-10">
          <div className="reveal lg:col-span-7 lg:row-start-1">
            <RouteMap {...map} />
          </div>
          <ol className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start">
            {steps.map((s, i) => (
              <li key={s.title} className="rm-step reveal grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-line py-5 last:border-b" data-step>
                <span className="num font-display text-xl text-ink-mute italic">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-display text-[1.45rem] leading-tight">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="grid grid-cols-5 gap-4 md:gap-6 lg:col-span-7 lg:row-start-2">
            <div className="reveal-img photo col-span-3 aspect-[4/3]">
              <Img src={photos[0]} fill sizes="(min-width: 1024px) 34vw, 60vw" className="object-cover" />
            </div>
            <div className="reveal-img photo col-span-2 mt-8 aspect-[3/4]">
              <Img src={photos[1]} fill sizes="(min-width: 1024px) 22vw, 40vw" className="object-cover" />
            </div>
          </div>
          <RouteMotion />
        </div>

        {stations.length > 0 && (
          <div className="reveal mt-14 md:mt-20">
            <h3 className="eyebrow">{stationLabels.title}</h3>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[32rem] border-collapse text-start">
                <thead>
                  <tr className="border-b border-ink/60 text-start text-sm text-ink-mute">
                    <th scope="col" className="py-3 pe-6 text-start font-medium">{stationLabels.name}</th>
                    <th scope="col" className="py-3 pe-6 text-start font-medium">{stationLabels.place}</th>
                    <th scope="col" className="py-3 text-start font-medium">{stationLabels.process}</th>
                  </tr>
                </thead>
                <tbody>
                  {stations.map((s, i) => (
                    <tr key={i} className="border-b border-line">
                      <th scope="row" className="py-4 pe-6 text-start font-display text-xl font-normal">{s.name}</th>
                      <td className="py-4 pe-6 text-ink-soft">{s.place}</td>
                      <td className="py-4 text-ink-soft">{s.process}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
