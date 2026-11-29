import { z } from "zod";

export const sendMemberMessageSchema = z.object({
  projectId: z.string().min(1, "Project ID is required."),
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must be 2000 characters or fewer."),
});

export const sendClientMessageSchema = z.object({
  portalToken: z.string().min(1, "Portal token is required."),
  projectId: z.string().min(1, "Project ID is required."),
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must be 2000 characters or fewer."),
});
