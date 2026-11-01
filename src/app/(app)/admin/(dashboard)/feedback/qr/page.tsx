import QRCode from "qrcode";
import { Suspense } from "react";
import { Download, ExternalLink } from "lucide-react";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PrintButton } from "./print-button";

export const metadata = { title: "Feedback QR code" };

const FEEDBACK_URL = `${(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/$/, "")}/feedback`;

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
        description="Put this on tables and at the counter. Guests scan it and land straight on the feedback form."
        crumbs={[{ label: "Guest feedback", href: "/admin/feedback" }]}
      />
      <PageBody>
        <Suspense fallback={<Skeleton className="mx-auto h-[36rem] w-full max-w-md" />}>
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
      <div id="qr-card" className="rounded-lg border bg-white p-8 text-center text-[#124234] shadow-sm">
        <BrandLogo className="mx-auto h-14 text-[#124234]" />
        <div className="mx-auto mt-6 w-full max-w-72 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-6 text-lg font-semibold">Tell us about your visit</p>
        <p className="mt-1 text-lg font-semibold" lang="am">
          ስለ ጉብኝትዎ ይንገሩን
        </p>
        <p className="mt-4 text-xs text-[#124234]/60">Scan with your phone camera · 2 minutes</p>
      </div>

      <div className="space-y-6">
        <section className="rounded-lg border bg-card">
          <header className="border-b px-5 py-4">
            <h2 className="text-sm font-semibold">Use it</h2>
          </header>
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <a href={download} download="eset-feedback-qr.svg">
                  <Download /> Download SVG
                </a>
              </Button>
              <PrintButton />
              <Button variant="outline" asChild>
                <a href="/feedback" target="_blank" rel="noreferrer">
                  <ExternalLink /> Open form
                </a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The SVG stays sharp at any size, so it works for table stickers, menus and posters. Print gives you a ready-made card.
            </p>
          </div>
        </section>

        <section className="rounded-lg border bg-card">
          <header className="border-b px-5 py-4">
            <h2 className="text-sm font-semibold">Form address</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">The page the QR code opens. It isn’t linked anywhere on the website.</p>
          </header>
          <div className="p-5">
            <input
              readOnly
              value={FEEDBACK_URL}
              aria-label="Feedback form URL"
              className="h-9 w-full rounded-md border border-input bg-muted/40 px-3 font-mono text-sm select-all"
            />
            {FEEDBACK_URL.includes("localhost") && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                This points at localhost. Set NEXT_PUBLIC_SITE_URL to your live domain before printing.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
