"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import {
  createMilestoneSchema,
  createProjectSchema,
  updateMilestoneStatusSchema,
  updateProjectSchema,
  updateProjectStatusSchema,
} from "@/lib/validations/project";
import type { ActionState } from "@/actions/workspace";
import type { MilestoneStatus, ProjectStatus } from "@prisma/client";

export async function createProjectAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();

  const parsed = createProjectSchema.safeParse({
    clientId: formData.get("clientId"),
    name: formData.get("name"),
    status: formData.get("status") || "not_started",
    description: formData.get("description") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await scopedDal(workspaceId).projects.create({
      clientId: parsed.data.clientId,
      name: parsed.data.name,
      status: parsed.data.status,
      description: parsed.data.description || null,
    });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not create project.",
    };
  }

  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateProjectAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();

  const parsed = updateProjectSchema.safeParse({
    id: formData.get("id"),
    clientId: formData.get("clientId"),
    name: formData.get("name"),
    status: formData.get("status"),
    description: formData.get("description") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await scopedDal(workspaceId).projects.update(
      parsed.data.id,
      {
        clientId: parsed.data.clientId,
        name: parsed.data.name,
        status: parsed.data.status,
        description: parsed.data.description || null,
      }
    );
    if (!updated) return { error: "Project not found." };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not update project.",
    };
  }

  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${parsed.data.id}`);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateProjectStatusAction(
  projectId: string,
  status: ProjectStatus
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();

  const parsed = updateProjectStatusSchema.safeParse({ id: projectId, status });
  if (!parsed.success) {
    return { error: "Invalid project status." };
  }

  const updated = await scopedDal(workspaceId).projects.updateStatus(
    parsed.data.id,
    parsed.data.status
  );
  if (!updated) return { error: "Project not found." };

  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${parsed.data.id}`);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteProjectAction(
  projectId: string,
  redirectAfter = false
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();
  if (!projectId) return { error: "Project ID is required." };

  const deleted = await scopedDal(workspaceId).projects.delete(projectId);
  if (!deleted) return { error: "Project not found." };

  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard");

  if (redirectAfter) {
    redirect("/dashboard/projects");
  }
  return { success: true };
}

export async function createMilestoneAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();

  const parsed = createMilestoneSchema.safeParse({
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    dueDate: formData.get("dueDate") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await scopedDal(workspaceId).milestones.create(parsed.data.projectId, {
      title: parsed.data.title,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
    });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not add milestone.",
    };
  }

  revalidatePath(`/dashboard/projects/${parsed.data.projectId}`);
  revalidatePath("/dashboard");
  revalidatePath("/portal", "layout");
  return { success: true };
}

export async function updateMilestoneStatusAction(
  milestoneId: string,
  projectId: string,
  status: MilestoneStatus
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();

  const parsed = updateMilestoneStatusSchema.safeParse({
    id: milestoneId,
    projectId,
    status,
  });
  if (!parsed.success) return { error: "Invalid milestone status." };

  const updated = await scopedDal(workspaceId).milestones.updateStatus(
    parsed.data.id,
    parsed.data.status
  );
  if (!updated) return { error: "Milestone not found." };

  revalidatePath(`/dashboard/projects/${parsed.data.projectId}`);
  revalidatePath("/dashboard");
  revalidatePath("/portal", "layout");
  return { success: true };
}

export async function deleteMilestoneAction(
  milestoneId: string,
  projectId: string
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();
  if (!milestoneId) return { error: "Milestone ID is required." };

  const deleted = await scopedDal(workspaceId).milestones.delete(milestoneId);
  if (!deleted) return { error: "Milestone not found." };

  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath("/dashboard");
  revalidatePath("/portal", "layout");
  return { success: true };
}
