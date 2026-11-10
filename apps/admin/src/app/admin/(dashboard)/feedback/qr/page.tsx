import QRCode from "qrcode";
import Link from "next/link";
import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { Notice, Panel } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PrintButton } from "@/app/admin/(dashboard)/feedback/qr/print-button";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Feedback QR code" };

const FEEDBACK_URL = siteUrl("/feedback");

// Print only the card: hide the rest of the page, then show the card on its own.
const PRINT_CSS = `
@media print {
  @page { margin: 12mm; }
  body * { visibility: hidden !important; }
  #qr-card, #qr-card * { visibility: visible !important; }
  #qr-card { position: fixed; inset: 0; margin: auto; width: 120mm; height: fit-content; border: 0 !important; box-shadow: none !important; }
}`;

export default function FeedbackQrPage() {
  return (
    <>
      <style>{PRINT_CSS}</style>
      <PageHeader
        title="QR code"
        am={amFor("/admin/feedback/qr")}
        description="One code for the counter, menus or posters. Guests scan it and land straight on the feedback form. Tables get their own codes in Locations."
      />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-[36rem] w-full max-w-md" />}>
          <QrCard />
        </Suspense>
      </PageBody>
    </>
  );
}

async function QrCard() {
  const svg = await QRCode.toString(FEEDBACK_URL, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#124234", light: "#ffffff" },
  });
  const download = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,28rem)_1fr]">
      <div id="qr-card" className="border bg-white p-8 text-center text-[#124234]">
        <BrandLogo className="mx-auto h-14 text-[#124234]" />
        <div className="mx-auto mt-6 w-full max-w-72 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-6 text-lg font-semibold">Tell us about your visit</p>
        <p className="mt-1 text-lg font-semibold" lang="am">
          ስለ ጉብኝትዎ ይንገሩን
        </p>
        <p className="mt-4 text-xs text-[#124234]/60">Scan with your phone camera · 2 minutes</p>
      </div>

      <div className="space-y-6">
        <Panel title="Use it">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <a href={download} download="eset-feedback-qr.svg">
                  Download SVG
                </a>
              </Button>
              <PrintButton />
              <Button variant="outline" size="sm" asChild>
                <a href={siteUrl("/feedback")} target="_blank" rel="noreferrer">
                  Open form ↗
                </a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The SVG stays sharp at any size, so it works for table stickers, menus and posters. Print gives you a ready-made card.
            </p>
          </div>
        </Panel>

        <Panel title="One code per table" description="Responses from this code have no branch, room or table.">
          <p className="text-xs text-muted-foreground">
            To see where each response comes from, add your branches, rooms and tables, and print each table its own code.{" "}
            <Link href="/admin/feedback/locations" className="font-semibold text-primary hover:underline">
              Locations ›
            </Link>
          </p>
        </Panel>

        <Panel title="Form address" description="The page the QR code opens. It isn’t linked anywhere on the website.">
          <input
            readOnly
            value={FEEDBACK_URL}
            aria-label="Feedback form URL"
            className="h-8 w-full border border-input bg-muted/40 px-2 font-mono text-[13px] select-all"
          />
          {FEEDBACK_URL.includes("localhost") && (
            <Notice tone="warning" className="mt-2">
              This points at localhost. Set NEXT_PUBLIC_SITE_URL to your live domain before printing.
            </Notice>
          )}
        </Panel>
      </div>
    </div>
  );
}
