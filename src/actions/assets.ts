"use server";

import { revalidatePath } from "next/cache";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import { deleteStorageObject } from "@/lib/storage";
import type { ActionState } from "@/actions/workspace";

export async function deleteAssetAction(assetId: string): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();
  if (!assetId) return { error: "Asset ID is required." };

  const deleted = await scopedDal(workspaceId).assets.delete(assetId);
  if (!deleted) {
    return { error: "File not found." };
  }

  await deleteStorageObject(deleted.storageKey);

  revalidatePath(`/dashboard/projects/${deleted.projectId}`);
  revalidatePath("/dashboard/files");
  revalidatePath("/dashboard");
  revalidatePath("/portal", "layout");

  return { success: true };
}
