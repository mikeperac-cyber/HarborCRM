import { z } from "zod";

export const INVOICE_STATUSES = ["draft", "sent", "paid"] as const;

export const createInvoiceSchema = z.object({
  clientId: z.string().min(1, "Please select a client."),
  number: z
    .string()
    .trim()
    .min(2, "Invoice number is required.")
    .max(40, "Invoice number is too long."),
  amountDollars: z.coerce
    .number()
    .positive("Amount must be greater than 0.")
    .max(1_000_000, "Amount is too large."),
  currency: z
    .string()
    .trim()
    .toLowerCase()
    .length(3, "Currency must be a 3-letter ISO code.")
    .default("usd"),
  status: z.enum(INVOICE_STATUSES).default("draft"),
  dueDate: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || !Number.isNaN(Date.parse(val)),
      "Please enter a valid due date."
    ),
});

export const updateInvoiceStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(INVOICE_STATUSES),
});

export const INVOICE_STATUS_META: Record<
  (typeof INVOICE_STATUSES)[number],
  { label: string; badgeVariant: "secondary" | "warning" | "success" }
> = {
  draft: { label: "Draft", badgeVariant: "secondary" },
  sent: { label: "Sent", badgeVariant: "warning" },
  paid: { label: "Paid", badgeVariant: "success" },
};
