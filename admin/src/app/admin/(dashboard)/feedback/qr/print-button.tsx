"use client";

import { Button } from "@eset/ui/button";

export function PrintButton() {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
      Print card
    </Button>
  );
}
