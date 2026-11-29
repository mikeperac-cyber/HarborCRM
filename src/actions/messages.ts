"use server";

import { revalidatePath } from "next/cache";
import {
  createClientPortalMessage,
  requireWorkspace,
  scopedDal,
} from "@/lib/dal";
import {
  sendClientMessageSchema,
  sendMemberMessageSchema,
} from "@/lib/validations/message";
import { sendProjectReplyEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/stripe";
import { checkRateLimit } from "@/lib/rate-limit";
import type { ActionState } from "@/actions/workspace";

export async function sendMemberMessageAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, workspace, workspaceId } = await requireWorkspace();

  const parsed = sendMemberMessageSchema.safeParse({
    projectId: formData.get("projectId"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.flatten().fieldErrors.body?.[0] ||
        "Please enter a valid message.",
    };
  }

  try {
    const { project } = await scopedDal(workspaceId).messages.createAsMember({
      projectId: parsed.data.projectId,
      userId: user.id,
      body: parsed.data.body,
    });

    // Notify client by email (best-effort; never blocks message delivery).
    await sendProjectReplyEmail({
      to: project.client.email,
      recipientName: project.client.name,
      senderName: user.name || workspace.name,
      workspaceName: workspace.name,
      projectName: project.name,
      messageBody: parsed.data.body,
      ctaUrl: `${getAppUrl()}/portal/${project.client.portalToken}`,
      ctaLabel: "View in Client Portal",
      brandColor: workspace.brandColor,
    });

    revalidatePath(`/dashboard/projects/${project.id}`);
    revalidatePath(`/portal/${project.client.portalToken}`);
    return { success: true };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not send message.",
    };
  }
}

export async function sendClientMessageAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = sendClientMessageSchema.safeParse({
    portalToken: formData.get("portalToken"),
    projectId: formData.get("projectId"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.flatten().fieldErrors.body?.[0] ||
        "Please enter a valid message.",
    };
  }

  // Rate limit client portal messages: max 10 per 10 minutes per portalToken.
  const limit = checkRateLimit(`portal-msg:${parsed.data.portalToken}`, {
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.allowed) {
    return {
      error: `Too many messages sent. Please wait ${limit.retryAfterSeconds}s before sending another.`,
    };
  }

  const result = await createClientPortalMessage({
    portalToken: parsed.data.portalToken,
    projectId: parsed.data.projectId,
    body: parsed.data.body,
  });

  if (!result) {
    return {
      error: "This portal link is invalid or has been revoked.",
    };
  }

  // Notify workspace members by email (best-effort).
  const recipientEmails = result.project.workspace.users.map((u) => u.email);
  if (recipientEmails.length > 0) {
    await sendProjectReplyEmail({
      to: recipientEmails,
      recipientName: result.project.workspace.name,
      senderName: result.project.client.name,
      workspaceName: result.project.workspace.name,
      projectName: result.project.name,
      messageBody: parsed.data.body,
      ctaUrl: `${getAppUrl()}/dashboard/projects/${result.project.id}`,
      ctaLabel: "Reply in Dashboard",
      brandColor: result.project.workspace.brandColor,
    });
  }

  revalidatePath(`/portal/${parsed.data.portalToken}`);
  revalidatePath(`/dashboard/projects/${result.project.id}`);
  return { success: true };
}
