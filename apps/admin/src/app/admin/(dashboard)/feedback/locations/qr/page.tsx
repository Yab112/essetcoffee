import QRCode from "qrcode";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, Notice, Panel } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PrintButton } from "@/app/admin/(dashboard)/feedback/qr/print-button";
import { requireStaff } from "@/lib/access/staff";
import { listLocations, type BranchWithAreas } from "@/lib/data/locations";
import { siteUrl } from "@/lib/site-url";
import { tableName } from "@eset/shared/locations";

export const metadata = { title: "Table QR codes" };

// One table's card, or a sheet with every table of a room, a branch, or all
// branches. Print shows only the cards: two per row, never split across pages.
const PRINT_CSS = `
@media print {
  @page { margin: 10mm; }
  body * { visibility: hidden !important; }
  #qr-print, #qr-print * { visibility: visible !important; }
  #qr-print { position: absolute; inset: 0 auto auto 0; width: 100%; display: grid !important; grid-template-columns: repeat(2, 1fr); gap: 8mm; }
  #qr-print.single { grid-template-columns: 1fr; width: 120mm; left: 50%; transform: translateX(-50%); }
  #qr-print .qr-card { break-inside: avoid; page-break-inside: avoid; border: 1px solid #12423433 !important; box-shadow: none !important; }
}`;

const tableUrl = (code: string) => siteUrl(`/feedback?t=${code}`);

type Card = { id: string; code: string; label: string; labelAm: string | null; area: string; areaId: string; branch: string; branchId: string; active: boolean };

function cardsFor(branches: BranchWithAreas[], sp: Record<string, string | string[] | undefined>) {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const [tableId, areaId, branchId] = [one("table"), one("area"), one("branch")];
  const all: Card[] = branches.flatMap((b) =>
    b.areas.flatMap((a) =>
      a.tables.map((t) => ({ id: t.id, code: t.code, label: t.label, labelAm: t.labelAm, area: a.name, branch: b.name, active: t.active && a.active && b.active, areaId: a.id, branchId: b.id })),
    ),
  );
  if (tableId) {
    const card = all.find((c) => c.id === tableId);
    return { mode: "table" as const, title: card ? `${tableName(card.label, null)} · ${card.area} · ${card.branch}` : "Table not found", cards: card ? [card] : [], skipped: 0 };
  }
  const pick = areaId ? all.filter((c) => c.areaId === areaId) : branchId ? all.filter((c) => c.branchId === branchId) : all;
  const area = areaId ? branches.flatMap((b) => b.areas.map((a) => ({ ...a, branch: b.name }))).find((a) => a.id === areaId) : undefined;
  const branch = branchId ? branches.find((b) => b.id === branchId) : undefined;
  const title = area ? `${area.name} · ${area.branch}` : branch ? branch.name : "All branches";
  const cards = pick.filter((c) => c.active);
  return { mode: "sheet" as const, title, cards, skipped: pick.length - cards.length };
}

export default function TableQrPage({ searchParams }: PageProps<"/admin/feedback/locations/qr">) {
  return (
    <>
      <style>{PRINT_CSS}</style>
      <PageHeader
        title="Table QR codes"
        am="የጠረጴዛ QR ኮዶች"
        crumbs={[{ label: "Locations", href: "/admin/feedback/locations" }]}
        description="Each card opens the feedback form for its own table. Print them and put each on the right table."
      />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-[36rem] w-full max-w-md" />}>
          <Cards searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Cards({ searchParams }: { searchParams: PageProps<"/admin/feedback/locations/qr">["searchParams"] }) {
  await requireStaff("feedback.view");
  const [branches, sp] = await Promise.all([listLocations(), searchParams]);
  const { mode, title, cards, skipped } = cardsFor(branches, sp);
  const svgs = await Promise.all(
    cards.map((c) => QRCode.toString(tableUrl(c.code), { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#124234", light: "#ffffff" } })),
  );
  const local = siteUrl("/").includes("localhost");

  if (cards.length === 0)
    return (
      <EmptyState title={mode === "table" ? "This table doesn’t exist any more" : "No active tables here"}>
        {mode === "table" ? "It may have been deleted." : skipped ? `${skipped} table${skipped === 1 ? " is" : "s are"} switched off.` : "Add tables first."}{" "}
        <Link href="/admin/feedback/locations" className="font-semibold text-primary hover:underline">
          Locations ›
        </Link>
      </EmptyState>
    );

  if (mode === "table") {
    const c = cards[0];
    const download = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgs[0])}`;
    return (
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,28rem)_1fr]">
        <div id="qr-print" className="single">
          <QrCard card={c} svg={svgs[0]} />
        </div>
        <div className="space-y-6">
          {!c.active && <Notice tone="warning">This table, its room or its branch is switched off. The code opens the form, but responses aren’t tagged with the table.</Notice>}
          <Panel title="Use it">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <a href={download} download={`eset-feedback-${c.branch}-${c.area}-${c.label}.svg`.replace(/[^\w.-]+/g, "-").toLowerCase()}>
                    Download SVG
                  </a>
                </Button>
                <PrintButton />
                <Button variant="outline" size="sm" asChild>
                  <a href={tableUrl(c.code)} target="_blank" rel="noreferrer">
                    Open form ↗
                  </a>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">The SVG stays sharp at any size, for table stickers and stands. Print gives you a ready-made card.</p>
            </div>
          </Panel>
          <Panel title="Table address" description={title}>
            <input readOnly value={tableUrl(c.code)} aria-label="Table form URL" className="h-8 w-full border border-input bg-muted/40 px-2 font-mono text-[13px] select-all" />
            {local && <LocalNotice />}
          </Panel>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm">
          <span className="font-semibold">{title}</span> · {cards.length} card{cards.length === 1 ? "" : "s"}
          {skipped > 0 && <span className="text-muted-foreground"> · {skipped} switched-off table{skipped === 1 ? "" : "s"} left out</span>}
        </p>
        <div className="ms-auto">
          <PrintButton />
        </div>
      </div>
      {local && <LocalNotice />}
      <div id="qr-print" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c, i) => (
          <QrCard key={c.id} card={c} svg={svgs[i]} compact />
        ))}
      </div>
    </div>
  );
}

function QrCard({ card: c, svg, compact }: { card: Card; svg: string; compact?: boolean }) {
  const am = tableName(c.label, c.labelAm, "am");
  const en = tableName(c.label, null, "en");
  return (
    <div className={`qr-card border bg-white text-center text-[#124234] ${compact ? "p-5" : "p-8"}`}>
      <BrandLogo className={`mx-auto text-[#124234] ${compact ? "h-9" : "h-14"}`} />
      <div className={`mx-auto w-full [&_svg]:h-auto [&_svg]:w-full ${compact ? "mt-3 max-w-44" : "mt-6 max-w-72"}`} dangerouslySetInnerHTML={{ __html: svg }} />
      <p className={`font-semibold ${compact ? "mt-3 text-base" : "mt-6 text-lg"}`}>Tell us about your visit</p>
      <p className={`font-semibold ${compact ? "text-base" : "mt-1 text-lg"}`} lang="am">
        ስለ ጉብኝትዎ ይንገሩን
      </p>
      <p className={`border-t border-[#124234]/15 font-semibold ${compact ? "mt-3 pt-2 text-sm" : "mt-5 pt-3"}`}>
        {en}
        {am !== en && (
          <span lang="am" className="font-normal">
            {" "}
            · {am}
          </span>
        )}
      </p>
      <p className="text-xs text-[#124234]/60">
        {c.area} · {c.branch}
      </p>
    </div>
  );
}

function LocalNotice() {
  return (
    <Notice tone="warning" className="mt-2">
      These codes point at localhost. Set NEXT_PUBLIC_SITE_URL to your live domain before printing.
    </Notice>
  );
}
