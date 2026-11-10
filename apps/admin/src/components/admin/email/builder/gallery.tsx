"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Notice } from "@/components/admin/kit";
import { renderEmail } from "@eset/shared/email/render";
import type { EmailDesign } from "@eset/shared/email/templates";
import { deleteEmailTemplate, saveCampaign, type CampaignInput } from "@/server/email-actions";
import type { PreviewContext } from "./builder";

// "New campaign": pick a design to start from. Each card is a small picture
// of the real email it creates.

export function TemplateGallery({ designs, saved, ctx }: { designs: EmailDesign[]; saved: EmailDesign[]; ctx: PreviewContext }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState(saved);
  const [, start] = useTransition();

  const create = (d: EmailDesign) => {
    setBusy(d.key);
    setError(null);
    start(async () => {
      const day = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      const input: CampaignInput = {
        name: `${d.key === "blank" ? "New campaign" : d.name} · ${day}`,
        subject: d.subject,
        preheader: d.preheader,
        blocks: d.blocks as CampaignInput["blocks"],
        locale: "en",
        audienceTags: [],
        audienceMatch: "any",
        audienceLocales: [],
        tracking: true,
      };
      try {
        const r = await saveCampaign(null, input);
        if (r.ok && r.id) return router.push(`/admin/email/campaigns/${r.id}`);
        setError(r.ok ? "Something went wrong." : r.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
      setBusy(null);
    });
  };

  return (
    <div className="space-y-8">
      {error && <Notice tone="critical">{error}</Notice>}
      <section>
        <h2 className="mb-3 text-sm font-semibold">Start from a design</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {designs.map((d) => (
            <Card key={d.key} d={d} ctx={ctx} busy={busy} onPick={() => create(d)} />
          ))}
        </ul>
      </section>
      {mine.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold">Saved by your team</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {mine.map((d) => (
              <Card
                key={d.key}
                d={d}
                ctx={ctx}
                busy={busy}
                onPick={() => create(d)}
                onDelete={() => {
                  if (!window.confirm(`Remove the saved design “${d.name}”? Campaigns made from it are not affected.`)) return;
                  start(async () => {
                    const r = await deleteEmailTemplate(d.key);
                    if (r.ok) setMine((l) => l.filter((x) => x.key !== d.key));
                    else setError(r.error);
                  });
                }}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Card({ d, ctx, busy, onPick, onDelete }: { d: EmailDesign; ctx: PreviewContext; busy: string | null; onPick: () => void; onDelete?: () => void }) {
  const html = useMemo(
    () => renderEmail({ subject: d.subject, preheader: d.preheader, blocks: d.blocks }, { ...ctx, recipient: { name: "Amina Haddad", company: "Harbour Roasters" }, unsubscribeUrl: "#" }).html,
    [d, ctx],
  );
  return (
    <li className="group relative flex flex-col border bg-card transition-colors hover:border-primary">
      <div className="relative h-56 overflow-hidden border-b bg-[#ece5d7]" aria-hidden>
        {d.blocks.length ? (
          <iframe title="" tabIndex={-1} srcDoc={html} sandbox="" loading="lazy" className="pointer-events-none absolute top-0 left-1/2 h-[1400px] w-[680px] origin-top -translate-x-1/2 scale-[0.42] border-0 bg-white" />
        ) : (
          <div className="absolute inset-6 flex items-center justify-center border-2 border-dashed border-[#c9bfac] text-xs text-[#7a7d72]">Empty email</div>
        )}
      </div>
      <button type="button" onClick={onPick} disabled={!!busy} className="flex flex-1 flex-col px-3 py-2.5 text-start outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          {busy === d.key && <Loader2 className="size-3.5 animate-spin" />}
          {d.name}
        </span>
        <span className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{d.description}</span>
      </button>
      {onDelete && (
        <button type="button" onClick={onDelete} title="Remove this saved design" className="absolute end-2 top-2 z-10 flex size-7 items-center justify-center bg-card/90 text-muted-foreground hover:text-destructive">
          <Trash2 className="size-3.5" />
          <span className="sr-only">Remove {d.name}</span>
        </button>
      )}
    </li>
  );
}
