import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "@/lib/storage";

export const presignUploadSchema = z.object({
  projectId: z.string().min(1, "Project ID is required."),
  name: z
    .string()
    .trim()
    .min(1, "File name is required.")
    .max(180, "File name is too long."),
  mime: z
    .string()
    .trim()
    .min(1, "MIME type is required.")
    .max(120),
  size: z
    .number()
    .int()
    .positive("File cannot be empty.")
    .max(MAX_UPLOAD_BYTES, "File exceeds the 50 MB upload limit."),
});

export const completeUploadSchema = presignUploadSchema.extend({
  storageKey: z.string().min(1, "Storage key is required."),
});

export type PresignUploadInput = z.infer<typeof presignUploadSchema>;
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>;
