import { refresh } from "@api/core/context";
import { redirect } from "@api/core/errors";
import { In } from "typeorm";
import { z } from "zod";
import { requireStaff } from "@api/lib/access/staff";
import { categoryRepo, feedbackRepo } from "@api/lib/db";
import { categorySchema, FEEDBACK_STATUSES } from "@eset/shared/validation";

export type ActionState = { error?: string; ok?: boolean; username?: string } | undefined;

// ---------- Feedback ----------

const uuid = z.uuid();
const patchSchema = z.object({
  status: z.enum(FEEDBACK_STATUSES).optional(),
  categoryId: uuid.nullable().optional(),
  starred: z.boolean().optional(),
  adminNote: z.string().max(2000).nullable().optional(),
});

export type FeedbackPatch = z.infer<typeof patchSchema>;

export async function updateFeedback(ids: string | string[], patch: FeedbackPatch) {
  await requireStaff("feedback.manage");
  const idList = z.array(uuid).min(1).max(500).parse(Array.isArray(ids) ? ids : [ids]);
  const data = patchSchema.parse(patch);
  if (Object.keys(data).length === 0) return { ok: true };
  await (await feedbackRepo()).update({ id: In(idList) }, data);
  refresh();
  return { ok: true };
}

export async function deleteFeedback(ids: string | string[], redirectTo?: string) {
  await requireStaff("feedback.manage");
  const idList = z.array(uuid).min(1).max(500).parse(Array.isArray(ids) ? ids : [ids]);
  await (await feedbackRepo()).delete({ id: In(idList) });
  if (redirectTo) redirect(redirectTo);
  refresh();
  return { ok: true };
}

// ---------- Categories ----------

export async function saveCategory(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff("feedback.manage");
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    color: formData.get("color"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const id = formData.get("id");
  const repo = await categoryRepo();
  try {
    if (id) await repo.update({ id: uuid.parse(id) }, parsed.data);
    else await repo.insert(parsed.data);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return { error: "A category with that name already exists." };
    throw err;
  }
  refresh();
  return { ok: true };
}

export async function deleteCategory(id: string) {
  await requireStaff("feedback.manage");
  await (await categoryRepo()).delete({ id: uuid.parse(id) });
  refresh();
  return { ok: true };
}
