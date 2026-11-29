import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckSquare,
  FileText,
  FolderKanban,
  Mail,
  MessageSquare,
  Receipt,
} from "lucide-react";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import { PROJECT_STATUS_META } from "@/lib/validations/project";
import { INVOICE_STATUS_META } from "@/lib/validations/invoice";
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
import { ClientRowActions } from "@/components/dashboard/client-actions";
import { ProjectFormDialog } from "@/components/dashboard/project-actions";

export const metadata = {
  title: "Client Details",
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { workspaceId } = await requireWorkspace();
  const { clientId } = await params;

  const client = await scopedDal(workspaceId).clients.getById(clientId);
  if (!client) {
    notFound();
  }

  const clientRow = {
    id: client.id,
    name: client.name,
    email: client.email,
    company: client.company,
    portalToken: client.portalToken,
    createdAt: client.createdAt,
    _count: {
      projects: client.projects.length,
      invoices: client.invoices.length,
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/clients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Clients
        </Link>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {client.name}
            </h1>
            {client.company && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                <Building2 className="h-3.5 w-3.5" />
                {client.company}
              </span>
            )}
          </div>
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Mail className="h-3.5 w-3.5" />
            {client.email}
          </p>
        </div>

        <ClientRowActions client={clientRow} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Projects */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-slate-500" />
                <CardTitle className="text-base">Projects</CardTitle>
              </div>
              <ProjectFormDialog
                mode="create"
                clients={[
                  {
                    id: client.id,
                    name: client.name,
                    company: client.company,
                  },
                ]}
                defaultClientId={client.id}
              />
            </div>
            <CardDescription>
              All engagements associated with {client.name}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {client.projects.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No projects yet for this client.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {client.projects.map((project) => {
                  const meta = PROJECT_STATUS_META[project.status];
                  return (
                    <li key={project.id} className="py-3">
                      <Link
                        href={`/dashboard/projects/${project.id}`}
                        className="group flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-medium text-slate-900 group-hover:underline">
                              {project.name}
                            </span>
                            <Badge variant={meta.badgeVariant}>
                              {meta.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <CheckSquare className="h-3 w-3" />
                              {project._count.milestones}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FileText className="h-3 w-3" />
                              {project._count.assets}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="h-3 w-3" />
                              {project._count.messages}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-slate-900" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Invoices */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-slate-500" />
                <CardTitle className="text-base">Invoices</CardTitle>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard/invoices">Manage Invoices</Link>
              </Button>
            </div>
            <CardDescription>
              Billing statements issued to {client.name}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {client.invoices.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No invoices issued yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {client.invoices.map((inv) => {
                  const meta = INVOICE_STATUS_META[inv.status];
                  return (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium text-slate-900">
                          {inv.number}
                        </p>
                        {inv.dueDate && (
                          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Due {formatUtcDate(inv.dueDate)}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-semibold text-slate-900">
                          {formatCurrency(inv.amountCents, inv.currency)}
                        </span>
                        <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
