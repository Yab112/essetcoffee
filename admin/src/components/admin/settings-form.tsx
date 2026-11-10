import { ContentForm, Section, TextField, WebAddressField, type WaitingChange } from "@/components/admin/form-kit";
import { saveSettings } from "@/server/content-actions";

// Site-wide settings. Saving asks for approval like any other website change.

type Office = { city?: string; country?: string; address?: string };
export type SettingsValues = {
  contact?: { email?: string; phone?: string; whatsapp?: string; calendly?: string; offices?: Office[] };
  social?: Record<string, string>;
  facts?: { tradingSince?: number; coffeeSince?: number; farmHectares?: number; farmAltitude?: string; markets?: string };
};

export function SettingsForm({ values, waiting }: { values: SettingsValues; waiting?: WaitingChange | null }) {
  const c = values.contact ?? {};
  const s = values.social ?? {};
  const f = values.facts ?? {};
  const offices = [0, 1, 2, 3].map((i) => c.offices?.[i] ?? {});

  return (
    <ContentForm
      perm="settings.edit"
      action={saveSettings}
      listHref="/admin"
      waiting={waiting}
      aside={<p className="text-xs text-muted-foreground">These details appear across the public website. Fields with a problem are marked after you send.</p>}
    >
      <Section title="Contact" description="Shown in the footer and on the Contact page.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="email" label="Email" type="email" defaultValue={c.email ?? ""} />
          <TextField name="phone" label="Phone" type="tel" defaultValue={c.phone ?? ""} />
          <TextField name="whatsapp" label="WhatsApp" type="tel" defaultValue={c.whatsapp ?? ""} hint="International format, e.g. +251…" />
          <WebAddressField name="calendly" label="Booking page (Calendly)" defaultValue={c.calendly ?? ""} placeholder="calendly.com/eset/meeting" />
        </div>
      </Section>

      <Section title="Offices" description="Leave the city empty to hide a row.">
        <div className="space-y-4">
          {offices.map((o, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr]">
              <TextField name={`office.${i}.city`} label="City" defaultValue={o.city ?? ""} />
              <TextField name={`office.${i}.country`} label="Country" defaultValue={o.country ?? ""} />
              <TextField name={`office.${i}.address`} label="Address" defaultValue={o.address ?? ""} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Social links" description="Open your page on each site and copy the address from the address bar. Empty ones are hidden.">
        <div className="grid gap-5 sm:grid-cols-2">
          {(["facebook", "instagram", "linkedin", "youtube", "tiktok"] as const).map((k) => (
            <WebAddressField
              key={k}
              name={`social.${k}`}
              label={k === "tiktok" ? "TikTok" : k === "youtube" ? "YouTube" : k === "linkedin" ? "LinkedIn" : k[0].toUpperCase() + k.slice(1)}
              defaultValue={s[k] ?? ""}
              placeholder={`${k === "linkedin" ? "linkedin.com/company" : `${k}.com`}/esetcoffee`}
            />
          ))}
        </div>
      </Section>

      <Section title="Company facts" description="These numbers appear on the home page. Only publish figures you can stand behind.">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField name="tradingSince" label="Trading since" type="number" defaultValue={f.tradingSince ?? 2004} />
          <TextField name="coffeeSince" label="Exporting coffee since" type="number" defaultValue={f.coffeeSince ?? 2020} />
          <TextField name="farmHectares" label="Farm size (ha)" type="number" defaultValue={f.farmHectares ?? ""} />
          <TextField name="farmAltitude" label="Farm altitude" defaultValue={f.farmAltitude ?? ""} placeholder="1,500–1,700 m" />
          <TextField name="markets" label="Markets" defaultValue={f.markets ?? ""} className="sm:col-span-2" />
        </div>
      </Section>
    </ContentForm>
  );
}
