"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createWorkspaceForUser,
  requireAuth,
  requireWorkspace,
  scopedDal,
} from "@/lib/dal";
import {
  createWorkspaceSchema,
  DEFAULT_BRAND_COLOR,
  updateWorkspaceSchema,
} from "@/lib/validations/workspace";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
};

export async function createWorkspaceAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireAuth();

  const parsed = createWorkspaceSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  await createWorkspaceForUser(user.id, {
    name: parsed.data.name,
    slug: parsed.data.slug || undefined,
  });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateWorkspaceAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();

  const parsed = updateWorkspaceSchema.safeParse({
    name: formData.get("name"),
    brandColor: formData.get("brandColor") || DEFAULT_BRAND_COLOR,
    logoUrl: formData.get("logoUrl") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  await scopedDal(workspaceId).workspace.updateSettings({
    name: parsed.data.name,
    brandColor: parsed.data.brandColor,
    logoUrl: parsed.data.logoUrl || null,
  });

  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/settings");
  revalidatePath("/portal", "layout");

  return { success: true };
}
