"use client";

import { useRouter } from "next/navigation";
import { PER_PAGE_OPTIONS } from "@eset/core/filters";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@eset/ui/select";

/**
 * "Rows per page" for admin lists. The choice lives in the address (?per=50),
 * like the other filters, so it survives reloads and shared links; changing
 * it goes back to page 1.
 */
export function PerPage({ value, fallback, path, query }: { value: number; fallback: number; path: string; query: string }) {
  const router = useRouter();
  const go = (v: string) => {
    const q = new URLSearchParams(query);
    q.delete("page");
    q.delete("per");
    if (Number(v) !== fallback) q.set("per", v);
    const s = q.toString();
    router.push(s ? `${path}?${s}` : path);
  };
  return (
    <label className="flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground">
      <span>Rows per page</span>
      <Select value={String(value)} onValueChange={go}>
        <SelectTrigger size="sm" className="w-[4.5rem]" aria-label="Rows per page">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PER_PAGE_OPTIONS.map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}
