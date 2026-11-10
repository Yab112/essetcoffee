import { findActiveTable } from "@api/lib/data/locations";
import { feedbackRepo } from "@api/lib/db";
import { RATING_KEYS } from "@eset/shared/questions";
import { feedbackSchema, type FeedbackInput, type Sentiment } from "@eset/shared/validation";

export type SubmitResult = { ok: true } | { ok: false; error: string };

function sentimentFor(avg: number): Sentiment {
  if (avg >= 3.75) return "positive";
  if (avg < 2.75) return "negative";
  return "neutral";
}

export async function submitFeedback(input: FeedbackInput): Promise<SubmitResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const { website, tableCode, ...data } = parsed.data;
  // Honeypot filled → silently pretend success.
  if (website) return { ok: true };

  const avg = RATING_KEYS.reduce((sum, k) => sum + data[k], 0) / RATING_KEYS.length;

  try {
    // Only the code comes from the browser; the place is looked up here. An
    // unknown or switched-off code is ignored: the answer is saved without a table.
    const place = await findActiveTable(tableCode);
    const repo = await feedbackRepo();
    await repo.insert({
      ...data,
      averageScore: Math.round(avg * 100) / 100,
      sentiment: sentimentFor(avg),
      status: "new",
      ...(place && {
        branchId: place.branch.id,
        areaId: place.area.id,
        tableId: place.table.id,
        branchName: place.branch.name,
        areaName: place.area.name,
        tableLabel: place.table.label,
      }),
    });
    return { ok: true };
  } catch (err) {
    console.error("submitFeedback failed", err);
    return { ok: false, error: "server" };
  }
}
