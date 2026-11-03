import QRCode from "qrcode";
import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { Notice, Panel } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/access/staff";
import { PrintButton } from "../../feedback/qr/print-button";

export const metadata = { title: "Menu QR code" };

const MENU_URL = `${(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/$/, "")}/menu`;

// Print only the card: hide the rest of the page, then show the card on its own.
const PRINT_CSS = `
@media print {
  @page { margin: 12mm; }
  body * { visibility: hidden !important; }
  #qr-card, #qr-card * { visibility: visible !important; }
  #qr-card { position: fixed; inset: 0; margin: auto; width: 120mm; height: fit-content; border: 0 !important; box-shadow: none !important; }
}`;

export default function MenuQrPage() {
  return (
    <>
      <style>{PRINT_CSS}</style>
      <PageHeader
        title="QR code"
        am={amFor("/admin/menu/qr")}
        crumbs={[{ label: "Café menu", href: "/admin/menu" }]}
        description="Put this on the tables. Guests scan it and see the menu on their phone, in English or Amharic."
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
  await requireStaff("menu.view");
  const svg = await QRCode.toString(MENU_URL, {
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
        <p className="mt-6 text-lg font-semibold">Our menu</p>
        <p className="mt-1 text-lg font-semibold" lang="am">
          የእኛ ሜኑ
        </p>
        <p className="mt-4 text-xs text-[#124234]/60">Scan with your phone camera</p>
      </div>

      <div className="space-y-6">
        <Panel title="Use it">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <a href={download} download="eset-menu-qr.svg">
                  Download SVG
                </a>
              </Button>
              <PrintButton />
              <Button variant="outline" size="sm" asChild>
                <a href="/menu" target="_blank" rel="noreferrer">
                  Open menu ↗
                </a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The SVG stays sharp at any size, so it works for table stickers, menus and posters. Print gives you a ready-made card.
            </p>
          </div>
        </Panel>

        <Panel title="Menu address" description="The page the QR code opens.">
          <input
            readOnly
            value={MENU_URL}
            aria-label="Menu URL"
            className="h-8 w-full border border-input bg-muted/40 px-2 font-mono text-[13px] select-all"
          />
          {MENU_URL.includes("localhost") && (
            <Notice tone="warning" className="mt-2">
              This points at localhost. Set NEXT_PUBLIC_SITE_URL to your live domain before printing.
            </Notice>
          )}
        </Panel>
      </div>
    </div>
  );
}
