"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type InvoiceStatus } from "@prisma/client";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import {
  createInvoiceSchema,
  updateInvoiceStatusSchema,
} from "@/lib/validations/invoice";
import { sendInvoiceSentEmail } from "@/lib/email";
import { formatCurrency, formatUtcDate } from "@/lib/utils";
import type { ActionState } from "@/actions/workspace";

export async function createInvoiceAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { workspace, workspaceId } = await requireWorkspace();

  const parsed = createInvoiceSchema.safeParse({
    clientId: formData.get("clientId"),
    number: formData.get("number"),
    amountDollars: formData.get("amountDollars"),
    currency: formData.get("currency") || "usd",
    status: formData.get("status") || "draft",
    dueDate: formData.get("dueDate") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const amountCents = Math.round(parsed.data.amountDollars * 100);
  const dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;

  try {
    const { invoice, client } = await scopedDal(workspaceId).invoices.create({
      clientId: parsed.data.clientId,
      number: parsed.data.number,
      amountCents,
      currency: parsed.data.currency,
      status: parsed.data.status,
      dueDate,
    });

    if (invoice.status === "sent") {
      await sendInvoiceSentEmail({
        to: client.email,
        clientName: client.name,
        workspaceName: workspace.name,
        invoiceNumber: invoice.number,
        formattedAmount: formatCurrency(invoice.amountCents, invoice.currency),
        dueDateLabel: invoice.dueDate ? formatUtcDate(invoice.dueDate) : null,
        portalToken: client.portalToken,
        brandColor: workspace.brandColor,
      });
    }

    revalidatePath("/dashboard/invoices");
    revalidatePath(`/portal/${client.portalToken}`);
    return { success: true };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return {
        error: `Invoice number "${parsed.data.number}" already exists in this workspace.`,
      };
    }
    return {
      error: err instanceof Error ? err.message : "Could not create invoice.",
    };
  }
}

export async function updateInvoiceStatusAction(
  invoiceId: string,
  status: InvoiceStatus
): Promise<ActionState> {
  const { workspace, workspaceId } = await requireWorkspace();

  const parsed = updateInvoiceStatusSchema.safeParse({ id: invoiceId, status });
  if (!parsed.success) return { error: "Invalid invoice status." };

  const result = await scopedDal(workspaceId).invoices.updateStatus(
    parsed.data.id,
    parsed.data.status
  );
  if (!result) return { error: "Invoice not found." };

  if (result.previousStatus !== "sent" && result.invoice.status === "sent") {
    await sendInvoiceSentEmail({
      to: result.client.email,
      clientName: result.client.name,
      workspaceName: workspace.name,
      invoiceNumber: result.invoice.number,
      formattedAmount: formatCurrency(
        result.invoice.amountCents,
        result.invoice.currency
      ),
      dueDateLabel: result.invoice.dueDate
        ? formatUtcDate(result.invoice.dueDate)
        : null,
      portalToken: result.client.portalToken,
      brandColor: workspace.brandColor,
    });
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath(`/portal/${result.client.portalToken}`);
  return { success: true };
}

export async function deleteInvoiceAction(
  invoiceId: string
): Promise<ActionState> {
  const { workspaceId } = await requireWorkspace();
  if (!invoiceId) return { error: "Invoice ID is required." };

  const deleted = await scopedDal(workspaceId).invoices.delete(invoiceId);
  if (!deleted) return { error: "Invoice not found." };

  revalidatePath("/dashboard/invoices");
  return { success: true };
}
