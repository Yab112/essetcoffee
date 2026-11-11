import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { StockBoard } from "@/components/admin/menu-stock-board";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { TableSkeleton } from "@/components/admin/skeletons";
import { getStockBoard } from "@/lib/data/menu";

export const metadata = { title: "Sold out" };

export default function StockPage() {
  return (
    <>
      <PageHeader title="Sold out" am={amFor("/admin/menu/stock")} description="Tap an item when it runs out, and again when it is back. Guests see the change at once." />
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={8} cols={2} caption={false} />}>
          <Board />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Board() {
  // needs "Mark items sold out" or "Manage the café menu"; the API checks
  const sections = await getStockBoard();
  return <StockBoard sections={sections} />;
}
