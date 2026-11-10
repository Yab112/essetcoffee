import type { Campaign } from "../types/email";
import { parseBlocks, type Block } from "./blocks";

/** Who a campaign goes to, in words. */
export function audienceLabel(c: Pick<Campaign, "audienceTags" | "audienceMatch" | "audienceLocales">) {
  const parts: string[] = [];
  parts.push(c.audienceTags.length ? `tagged ${c.audienceTags.join(c.audienceMatch === "all" ? " + " : " or ")}` : "everyone subscribed");
  if (c.audienceLocales.length) parts.push(`in ${c.audienceLocales.map((l) => l.toUpperCase()).join(", ")}`);
  return parts.join(" ");
}

/** The blocks of a campaign, parsed. */
export function campaignBlocks(c: Pick<Campaign, "blocks">): Block[] {
  return parseBlocks(c.blocks);
}
