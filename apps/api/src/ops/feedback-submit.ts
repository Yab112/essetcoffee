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

  const { website, ...data } = parsed.data;
  // Honeypot filled → silently pretend success.
  if (website) return { ok: true };

  const avg = RATING_KEYS.reduce((sum, k) => sum + data[k], 0) / RATING_KEYS.length;

  try {
    const repo = await feedbackRepo();
    await repo.insert({
      ...data,
      averageScore: Math.round(avg * 100) / 100,
      sentiment: sentimentFor(avg),
      status: "new",
    });
    return { ok: true };
  } catch (err) {
    console.error("submitFeedback failed", err);
    return { ok: false, error: "server" };
  }
}
