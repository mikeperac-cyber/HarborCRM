"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { InvoiceStatus } from "@prisma/client";
import {
  createInvoiceAction,
  deleteInvoiceAction,
  updateInvoiceStatusAction,
} from "@/actions/invoices";
import type { ActionState } from "@/actions/workspace";
import {
  INVOICE_STATUSES,
  INVOICE_STATUS_META,
} from "@/lib/validations/invoice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type InvoiceClientOption = {
  id: string;
  name: string;
  company: string | null;
};

const initialState: ActionState = {};

export function CreateInvoiceDialog({
  clients,
  suggestedNumber,
}: {
  clients: InvoiceClientOption[];
  suggestedNumber: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    createInvoiceAction,
    initialState
  );

  useEffect(() => {
    if (state.success) {
      setOpen(false);
    }
  }, [state.success]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={clients.length === 0}>
          <Plus className="h-4 w-4" />
          New invoice
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create an invoice</DialogTitle>
          <DialogDescription>
            Sent and paid invoices appear in your client&apos;s portal. Marking
            an invoice as Sent emails your client automatically.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4">
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {state.error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="inv-client">Client</Label>
              <NativeSelect
                id="inv-client"
                name="clientId"
                defaultValue={clients[0]?.id ?? ""}
                required
                disabled={isPending}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` (${c.company})` : ""}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-number">Invoice number</Label>
              <Input
                id="inv-number"
                name="number"
                defaultValue={suggestedNumber}
                placeholder="INV-2026-002"
                required
                disabled={isPending}
              />
              {state.fieldErrors?.number?.[0] && (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.number[0]}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="inv-amount">Amount</Label>
              <Input
                id="inv-amount"
                name="amountDollars"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="1500.00"
                required
                disabled={isPending}
              />
              {state.fieldErrors?.amountDollars?.[0] && (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.amountDollars[0]}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-currency">Currency</Label>
              <NativeSelect
                id="inv-currency"
                name="currency"
                defaultValue="usd"
                disabled={isPending}
              >
                <option value="usd">USD ($)</option>
                <option value="eur">EUR (€)</option>
                <option value="gbp">GBP (£)</option>
                <option value="cad">CAD ($)</option>
                <option value="aud">AUD ($)</option>
              </NativeSelect>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-status">Status</Label>
              <NativeSelect
                id="inv-status"
                name="status"
                defaultValue="draft"
                disabled={isPending}
              >
                {INVOICE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {INVOICE_STATUS_META[s].label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="inv-due">
              Due date <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="inv-due"
              name="dueDate"
              type="date"
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function InvoiceRowControls({
  invoiceId,
  invoiceNumber,
  status,
}: {
  invoiceId: string;
  invoiceNumber: string;
  status: InvoiceStatus;
}) {
  const [value, setValue] = useState<InvoiceStatus>(status);
  const [isUpdating, startUpdate] = useTransition();
  const [isDeleting, startDelete] = useTransition();

  useEffect(() => {
    setValue(status);
  }, [status]);

  return (
    <div className="flex items-center gap-2">
      <NativeSelect
        aria-label={`Status for invoice ${invoiceNumber}`}
        value={value}
        disabled={isUpdating || isDeleting}
        onChange={(e) => {
          const nextStatus = e.target.value as InvoiceStatus;
          setValue(nextStatus);
          startUpdate(async () => {
            await updateInvoiceStatusAction(invoiceId, nextStatus);
          });
        }}
        className="h-8 w-28 text-xs"
      >
        {INVOICE_STATUSES.map((s) => (
          <option key={s} value={s}>
            {INVOICE_STATUS_META[s].label}
          </option>
        ))}
      </NativeSelect>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={isDeleting || isUpdating}
        onClick={() => {
          if (!window.confirm(`Delete invoice ${invoiceNumber}?`)) return;
          startDelete(async () => {
            await deleteInvoiceAction(invoiceId);
          });
        }}
        className="h-8 w-8 text-muted-foreground hover:text-destructive"
        aria-label={`Delete invoice ${invoiceNumber}`}
      >
        {isDeleting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" />
        )}
      </Button>
    </div>
  );
}
