import Link from "next/link";
import { Users, Building2, Mail, FolderKanban } from "lucide-react";
import {
  FREE_PLAN_CLIENT_LIMIT,
  requireWorkspace,
  scopedDal,
} from "@/lib/dal";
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
  ClientFormDialog,
  ClientRowActions,
} from "@/components/dashboard/client-actions";

export const metadata = {
  title: "Clients",
};

export default async function ClientsPage() {
  const { workspace, workspaceId } = await requireWorkspace();
  const clients = await scopedDal(workspaceId).clients.list();

  const isFreePlan = workspace.plan === "free";
  const atClientLimit = isFreePlan && clients.length >= FREE_PLAN_CLIENT_LIMIT;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Clients
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage clients and their passwordless portal links.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isFreePlan && (
            <Badge variant={atClientLimit ? "warning" : "secondary"}>
              {clients.length} / {FREE_PLAN_CLIENT_LIMIT} Free clients
            </Badge>
          )}
          <ClientFormDialog mode="create" disabled={atClientLimit} />
        </div>
      </div>

      {atClientLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
          <p>
            You&apos;ve reached the {FREE_PLAN_CLIENT_LIMIT}-client limit on the
            Free plan. Upgrade to Pro ($19/mo) for unlimited clients.
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link href="/dashboard/billing">Upgrade to Pro</Link>
          </Button>
        </div>
      )}

      {clients.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Users className="h-6 w-6" />
            </div>
            <CardTitle className="text-base">No clients yet</CardTitle>
            <CardDescription className="mx-auto max-w-sm">
              Add your first client to generate their passwordless portal link
              and start sharing project updates.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <ClientFormDialog mode="create" />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="divide-y divide-slate-200">
            {clients.map((client) => (
              <div
                key={client.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/clients/${client.id}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {client.name}
                    </Link>
                    {client.company && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        <Building2 className="h-3 w-3" />
                        {client.company}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {client.email}
                    </span>
                    <Link
                      href={`/dashboard/projects?clientId=${client.id}`}
                      className="inline-flex items-center gap-1 hover:text-slate-900 hover:underline"
                    >
                      <FolderKanban className="h-3.5 w-3.5" />
                      {client._count.projects}{" "}
                      {client._count.projects === 1 ? "project" : "projects"}
                    </Link>
                  </div>
                </div>

                <ClientRowActions client={client} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
