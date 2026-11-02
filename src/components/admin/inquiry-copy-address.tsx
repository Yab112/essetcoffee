"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Copies the delivery address in the order a courier booking form (DHL, FedEx, UPS) asks for it. */
export function CopyAddress({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Address copied. Paste it into the courier booking.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn’t copy. Select the address and copy it by hand.");
    }
  };
  return (
    <Button type="button" size="sm" variant="outline" onClick={copy}>
      {copied ? "Copied" : "Copy for courier"}
    </Button>
  );
}
