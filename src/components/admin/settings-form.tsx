"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Section, TextField } from "@/components/admin/form-kit";
import { Button } from "@/components/ui/button";
import { saveSettings } from "@/server/content-actions";

type Office = { city?: string; country?: string; address?: string };
export type SettingsValues = {
  contact?: { email?: string; phone?: string; whatsapp?: string; calendly?: string; offices?: Office[] };
  social?: Record<string, string>;
  facts?: { tradingSince?: number; coffeeSince?: number; farmHectares?: number; farmAltitude?: string; markets?: string };
};

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  useEffect(() => {
    if (state?.ok) toast.success("Saved. The website is updated.");
    else if (state?.error) toast.error(state.error);
  }, [state]);

  const c = values.contact ?? {};
  const s = values.social ?? {};
  const f = values.facts ?? {};
  const offices = [0, 1, 2, 3].map((i) => c.offices?.[i] ?? {});
  const issue = (k: string) => state?.issues?.[k];

  return (
    <form action={action} className="max-w-4xl space-y-6">
      <Section title="Contact" description="Shown in the footer and on the Contact page.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="email" label="Email" type="email" defaultValue={c.email ?? ""} hint={issue("email")} />
          <TextField name="phone" label="Phone" type="tel" defaultValue={c.phone ?? ""} />
          <TextField name="whatsapp" label="WhatsApp" type="tel" defaultValue={c.whatsapp ?? ""} hint="International format, e.g. +251…" />
          <TextField name="calendly" label="Calendly link" type="url" defaultValue={c.calendly ?? ""} placeholder="https://calendly.com/…" />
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

      <Section title="Social links" description="Full URLs. Empty links are hidden.">
        <div className="grid gap-5 sm:grid-cols-2">
          {(["facebook", "instagram", "linkedin", "youtube", "tiktok"] as const).map((k) => (
            <TextField
              key={k}
              name={`social.${k}`}
              label={k === "tiktok" ? "TikTok" : k === "youtube" ? "YouTube" : k === "linkedin" ? "LinkedIn" : k[0].toUpperCase() + k.slice(1)}
              type="url"
              defaultValue={s[k] ?? ""}
              hint={issue(`social.${k}`)}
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

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {pending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
