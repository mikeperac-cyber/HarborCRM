import Link from "next/link";
import { Calendar, Receipt, Users, ArrowRight } from "lucide-react";
import type { InvoiceStatus } from "@prisma/client";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import {
  INVOICE_STATUSES,
  INVOICE_STATUS_META,
} from "@/lib/validations/invoice";
import { formatCurrency, formatUtcDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CreateInvoiceDialog,
  InvoiceRowControls,
} from "@/components/dashboard/invoice-actions";

export const metadata = {
  title: "Invoices",
};

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { workspaceId } = await requireWorkspace();
  const dal = scopedDal(workspaceId);
  const params = await searchParams;

  const activeStatus = INVOICE_STATUSES.includes(
    params.status as InvoiceStatus
  )
    ? (params.status as InvoiceStatus)
    : undefined;

  const [clientOptions, allInvoices] = await Promise.all([
    dal.clients.listOptions(),
    dal.invoices.list(),
  ]);

  const filteredInvoices = activeStatus
    ? allInvoices.filter((i) => i.status === activeStatus)
    : allInvoices;

  let paidCents = 0;
  let sentCents = 0;
  let draftCount = 0;
  const year = new Date().getFullYear();
  const yearPrefix = `INV-${year}-`;
  let maxSeq = 0;

  for (const inv of allInvoices) {
    if (inv.status === "paid") paidCents += inv.amountCents;
    else if (inv.status === "sent") sentCents += inv.amountCents;
    else if (inv.status === "draft") draftCount += 1;

    if (inv.number.startsWith(yearPrefix)) {
      const seq = Number.parseInt(inv.number.slice(yearPrefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }

  const suggestedNumber = `${yearPrefix}${String(maxSeq + 1).padStart(3, "0")}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Invoices
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and track client invoices. Sent &amp; paid invoices appear in
            each client&apos;s portal.
          </p>
        </div>
        <CreateInvoiceDialog
          clients={clientOptions}
          suggestedNumber={suggestedNumber}
        />
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Paid
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-emerald-700">
              {formatCurrency(paidCents)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Outstanding (Sent)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-slate-900">
              {formatCurrency(sentCents)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Drafts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-slate-900">{draftCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/dashboard/invoices"
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            !activeStatus
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
          }`}
        >
          All
        </Link>
        {INVOICE_STATUSES.map((status) => (
          <Link
            key={status}
            href={`/dashboard/invoices?status=${status}`}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              activeStatus === status
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
            }`}
          >
            {INVOICE_STATUS_META[status].label}
          </Link>
        ))}
      </div>

      {clientOptions.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Users className="h-6 w-6" />
            </div>
            <CardTitle className="text-base">Add a client first</CardTitle>
            <CardDescription className="mx-auto max-w-sm">
              Create a client before issuing your first invoice.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild>
              <Link href="/dashboard/clients">
                Go to Clients
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : filteredInvoices.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Receipt className="h-6 w-6" />
            </div>
            <CardTitle className="text-base">
              {activeStatus ? "No invoices match this status" : "No invoices yet"}
            </CardTitle>
            <CardDescription className="mx-auto max-w-sm">
              {activeStatus
                ? "Try clearing the filter or create a new invoice."
                : "Create your first invoice to track payments and share statements in your client portal."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <CreateInvoiceDialog
              clients={clientOptions}
              suggestedNumber={suggestedNumber}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="divide-y divide-slate-200">
            {filteredInvoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status];
              return (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {inv.number}
                      </span>
                      <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                      <span className="text-sm font-semibold text-slate-900">
                        {formatCurrency(inv.amountCents, inv.currency)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>
                        {inv.client.name}
                        {inv.client.company ? ` · ${inv.client.company}` : ""}
                      </span>
                      {inv.dueDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Due {formatUtcDate(inv.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  <InvoiceRowControls
                    invoiceId={inv.id}
                    invoiceNumber={inv.number}
                    status={inv.status}
                  />
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
