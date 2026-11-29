"use server";

import { revalidatePath } from "next/cache";
import {
  FREE_PLAN_CLIENT_LIMIT,
  requireWorkspace,
  scopedDal,
} from "@/lib/dal";
import {
  createClientSchema,
  updateClientSchema,
} from "@/lib/validations/client";
import { sendClientPortalInviteEmail } from "@/lib/email";
import type { ActionState } from "@/actions/workspace";

export async function createClientAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspace, workspaceId } = await requireWorkspace();
  const dal = scopedDal(workspaceId);

  const parsed = createClientSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const clientData = {
    name: parsed.data.name,
    email: parsed.data.email,
    company: parsed.data.company || null,
  };

  const created =
    workspace.plan === "free"
      ? await dal.clients.createWithinLimit(FREE_PLAN_CLIENT_LIMIT, clientData)
      : await dal.clients.create(clientData);

  if (!created) {
    return {
      error: `Free plan is limited to ${FREE_PLAN_CLIENT_LIMIT} clients. Upgrade to Pro in Billing for unlimited clients.`,
    };
  }

  if (formData.get("sendPortalEmail") === "on") {
    await sendClientPortalInviteEmail({
      to: created.email,
      clientName: created.name,
      workspaceName: workspace.name,
      portalToken: created.portalToken,
      brandColor: workspace.brandColor,
    });
  }

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateClientAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();
  const dal = scopedDal(workspaceId);

  const parsed = updateClientSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const updated = await dal.clients.update(parsed.data.id, {
    name: parsed.data.name,
    email: parsed.data.email,
    company: parsed.data.company || null,
  });

  if (!updated) {
    return { error: "Client not found." };
  }

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/projects");
  return { success: true };
}

export async function deleteClientAction(clientId: string): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();
  if (!clientId) return { error: "Client ID is required." };

  const deleted = await scopedDal(workspaceId).clients.delete(clientId);
  if (!deleted) return { error: "Client not found." };

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function regeneratePortalTokenAction(
  clientId: string
): Promise<ActionState & { portalToken?: string }> {
  const { workspaceId } = await requireWorkspace();
  if (!clientId) return { error: "Client ID is required." };

  const portalToken = await scopedDal(
    workspaceId
  ).clients.regeneratePortalToken(clientId);

  if (!portalToken) return { error: "Client not found." };

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/projects");
  return { success: true, portalToken };
}

export async function sendClientPortalEmailAction(
  clientId: string
): Promise<ActionState & { mode?: "resend" | "console" }> {
  const { workspace, workspaceId } = await requireWorkspace();
  if (!clientId) return { error: "Client ID is required." };

  const client = await scopedDal(workspaceId).clients.getById(clientId);
  if (!client) return { error: "Client not found." };

  const result = await sendClientPortalInviteEmail({
    to: client.email,
    clientName: client.name,
    workspaceName: workspace.name,
    portalToken: client.portalToken,
    brandColor: workspace.brandColor,
  });

  if (!result.delivered) {
    return { error: result.error || "Failed to send portal email." };
  }

  return { success: true, mode: result.mode };
}
