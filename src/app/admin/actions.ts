"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { In } from "typeorm";
import { z } from "zod";
import { checkCredentials, endSession, requireAdmin, startSession } from "@/lib/auth";
import { categoryRepo, feedbackRepo } from "@/lib/db";
import { categorySchema, FEEDBACK_STATUSES } from "@/lib/validation";

export type ActionState = { error?: string; ok?: boolean; username?: string } | undefined;

// ---------- Auth ----------

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!checkCredentials(username, password)) {
    return { error: "Invalid username or password.", username };
  }
  await startSession(username);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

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
  await requireAdmin();
  const idList = z.array(uuid).min(1).max(500).parse(Array.isArray(ids) ? ids : [ids]);
  const data = patchSchema.parse(patch);
  if (Object.keys(data).length === 0) return { ok: true };
  await (await feedbackRepo()).update({ id: In(idList) }, data);
  refresh();
  return { ok: true };
}

export async function deleteFeedback(ids: string | string[], redirectTo?: string) {
  await requireAdmin();
  const idList = z.array(uuid).min(1).max(500).parse(Array.isArray(ids) ? ids : [ids]);
  await (await feedbackRepo()).delete({ id: In(idList) });
  if (redirectTo) redirect(redirectTo);
  refresh();
  return { ok: true };
}

// ---------- Categories ----------

export async function saveCategory(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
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
  await requireAdmin();
  await (await categoryRepo()).delete({ id: uuid.parse(id) });
  refresh();
  return { ok: true };
}
