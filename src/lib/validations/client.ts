import { z } from "zod";

export const createClientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Client name must be at least 2 characters.")
    .max(80, "Client name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  company: z
    .string()
    .trim()
    .max(80, "Company name must be 80 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export const updateClientSchema = createClientSchema.extend({
  id: z.string().min(1, "Client ID is required."),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
