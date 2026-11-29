import { z } from "zod";

export const PROJECT_STATUSES = [
  "not_started",
  "in_progress",
  "review",
  "done",
  "archived",
] as const;

export const MILESTONE_STATUSES = ["pending", "in_progress", "done"] as const;

export const createProjectSchema = z.object({
  clientId: z.string().min(1, "Please select a client."),
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters.")
    .max(100, "Project name must be 100 characters or fewer."),
  status: z.enum(PROJECT_STATUSES).default("not_started"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2000 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export const updateProjectSchema = createProjectSchema.extend({
  id: z.string().min(1, "Project ID is required."),
});

export const updateProjectStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(PROJECT_STATUSES),
});

export const createMilestoneSchema = z.object({
  projectId: z.string().min(1),
  title: z
    .string()
    .trim()
    .min(2, "Milestone title must be at least 2 characters.")
    .max(120, "Milestone title must be 120 characters or fewer."),
  dueDate: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || !Number.isNaN(Date.parse(val)),
      "Please enter a valid due date."
    ),
});

export const updateMilestoneStatusSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  status: z.enum(MILESTONE_STATUSES),
});

export const PROJECT_STATUS_META: Record<
  (typeof PROJECT_STATUSES)[number],
  { label: string; badgeVariant: "secondary" | "default" | "warning" | "success" | "outline" }
> = {
  not_started: { label: "Not Started", badgeVariant: "secondary" },
  in_progress: { label: "In Progress", badgeVariant: "default" },
  review: { label: "In Review", badgeVariant: "warning" },
  done: { label: "Done", badgeVariant: "success" },
  archived: { label: "Archived", badgeVariant: "outline" },
};

export const MILESTONE_STATUS_META: Record<
  (typeof MILESTONE_STATUSES)[number],
  { label: string; badgeVariant: "secondary" | "default" | "success" }
> = {
  pending: { label: "Pending", badgeVariant: "secondary" },
  in_progress: { label: "In Progress", badgeVariant: "default" },
  done: { label: "Done", badgeVariant: "success" },
};
