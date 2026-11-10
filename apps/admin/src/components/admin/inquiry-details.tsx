import type { Inquiry } from "@eset/shared/types/content";
import en from "@eset/shared/i18n/dictionaries/en";
import { formatMonth, formatSlot, readDetails, tzCity, type Profile } from "@eset/shared/inquiry/details";
import { ADDIS_TZ, NEEDS_PHONE, incotermPlace } from "@eset/shared/inquiry/options";
import { CopyAddress } from "./inquiry-copy-address";
import { whatsappNumber } from "./inquiry-bits";
import { Panel } from "./kit";

// The type-specific part of a request: the courier address for samples, the
// order terms for a price offer, the call times for a call, the subject for a
// question. Old requests (before the forms had their own fields) show nothing here.

const o = en.contact.opt;
const PROCESS = en.process as Record<string, string>;

function Item({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children ?? "—"}</dd>
    </div>
  );
}

function profileLine(p: Profile) {
  const parts = [p.regions.map((r) => r.charAt(0).toUpperCase() + r.slice(1)).join(", "), p.processes.map((x) => PROCESS[x] ?? x).join(", "), p.grades.join(", ")];
  return parts.filter(Boolean).join(" · ");
}

function ProfileItems({ p }: { p: Profile }) {
  const line = profileLine(p);
  if (!line && !p.text) return null;
  return (
    <Item label="Coffee profile (instead of, or as well as, lots)" wide>
      {line && <span className="block">{line}</span>}
      {p.text && <span className="block text-muted-foreground">“{p.text}”</span>}
    </Item>
  );
}

function PhoneLink({ phone }: { phone: string | null }) {
  if (!phone) return <>—</>;
  const wa = whatsappNumber(phone);
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <a href={`tel:${phone.replace(/\s/g, "")}`} className="text-primary hover:underline" dir="ltr">
        {phone}
      </a>
      {wa && (
        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
          WhatsApp ↗
        </a>
      )}
    </span>
  );
}

export function InquiryDetailsPanel({ i }: { i: Inquiry }) {
  const p = readDetails(i);

  if (p.kind === "sample") {
    const a = p.d.address;
    const lines = [i.name, i.company, a.street, a.street2, [a.postcode, a.city].filter(Boolean).join(" "), a.country].filter(Boolean) as string[];
    const courier = [...lines, i.phone ? `Phone: ${i.phone}` : "", `Email: ${i.email}`].filter(Boolean).join("\n");
    return (
      <Panel title="Sample shipment" action={<CopyAddress text={courier} />}>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <Item label="Deliver to" wide>
            <address className="leading-relaxed whitespace-pre-line not-italic">{lines.join("\n")}</address>
          </Item>
          <Item label="Phone for the courier">
            <PhoneLink phone={i.phone} />
          </Item>
          <Item label="Business">{p.d.role ? o.role[p.d.role] : null}</Item>
          <Item label="Sample size per lot">{o.size[p.d.sampleSize]}</Item>
          <Item label="Their courier account">{p.d.courierAccount ? <span className="font-mono text-xs">{p.d.courierAccount}</span> : "None, we pay"}</Item>
          <ProfileItems p={p.d.profile} />
        </dl>
      </Panel>
    );
  }

  if (p.kind === "quote") {
    const d = p.d;
    return (
      <Panel title="Price offer request">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <Item label="Quantity">
            <span className="font-medium">{i.quantity}</span>
          </Item>
          <Item label="Terms">
            <span className="font-medium">{incotermPlace(d.incoterm, d.port)}</span>
          </Item>
          <Item label="Destination port">{d.port}</Item>
          <Item label="Target shipment">{d.window === "flexible" ? "Flexible, as soon as possible" : formatMonth(d.window, "en-GB")}</Item>
          <Item label="Packaging">{d.packaging ? o.packaging[d.packaging] : null}</Item>
          <Item label="Certifications">{d.certifications.length ? d.certifications.map((c) => o.cert[c]).join(", ") : null}</Item>
          <Item label="Payment terms">{d.payment ? o.payment[d.payment] : null}</Item>
          <ProfileItems p={d.profile} />
        </dl>
      </Panel>
    );
  }

  if (p.kind === "meeting") {
    const d = p.d;
    const theirs = tzCity(d.timeZone);
    return (
      <Panel title="Call request">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <Item label="Topic">{o.topic[d.topic]}</Item>
          <Item label="Call via">{o.method[d.method]}</Item>
          {(NEEDS_PHONE as readonly string[]).includes(d.method) && (
            <Item label="Number to call">
              <PhoneLink phone={i.phone} />
            </Item>
          )}
          <Item label="Their time zone">{d.timeZone}</Item>
        </dl>
        <table className="mt-5 w-full text-[13px]">
          <thead>
            <tr className="border-b text-start text-[11px] text-muted-foreground">
              <th className="py-1.5 pe-4 text-start font-normal">Preferred</th>
              <th className="py-1.5 pe-4 text-start font-normal">Addis Ababa</th>
              <th className="py-1.5 text-start font-normal">Their time ({theirs})</th>
            </tr>
          </thead>
          <tbody>
            {d.slots.map((s, n) => (
              <tr key={s} className="border-b last:border-0">
                <td className="py-2 pe-4 text-muted-foreground">Option {n + 1}</td>
                <td className="py-2 pe-4 font-medium whitespace-nowrap">{formatSlot(s, ADDIS_TZ)}</td>
                <td className="py-2 whitespace-nowrap">{formatSlot(s, d.timeZone)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    );
  }

  if (p.kind === "contact") {
    return (
      <Panel title="Question">
        <dl>
          <Item label="Subject">
            <span className="font-medium">{p.d.subject}</span>
          </Item>
        </dl>
      </Panel>
    );
  }

  return null;
}
