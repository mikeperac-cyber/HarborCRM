import { z } from "zod";

export const DEFAULT_BRAND_COLOR = "#0f172a";

export const BRAND_COLOR_PRESETS = [
  { name: "Slate", value: "#0f172a" },
  { name: "Harbor Blue", value: "#1d4ed8" },
  { name: "Teal", value: "#0f766e" },
  { name: "Emerald", value: "#047857" },
  { name: "Indigo", value: "#4338ca" },
  { name: "Rose", value: "#be123c" },
  { name: "Amber", value: "#b45309" },
] as const;

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters.")
    .max(60, "Workspace name must be 60 characters or fewer."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug can only contain lowercase letters, numbers, and hyphens."
    )
    .min(2, "Slug must be at least 2 characters.")
    .max(48, "Slug must be 48 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters.")
    .max(60, "Workspace name must be 60 characters or fewer."),
  brandColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Please enter a valid hex color (e.g. #0f172a).")
    .default(DEFAULT_BRAND_COLOR),
  logoUrl: z
    .string()
    .trim()
    .url("Logo URL must be a valid https:// URL.")
    .refine(
      (val) => val.startsWith("https://"),
      "Logo URL must use https://."
    )
    .optional()
    .or(z.literal("")),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
