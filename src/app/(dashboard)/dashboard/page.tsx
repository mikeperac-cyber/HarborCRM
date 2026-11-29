import Link from "next/link";
import {
  Users,
  FolderKanban,
  FileText,
  ArrowRight,
  MessageSquare,
  Calendar,
  Clock,
} from "lucide-react";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import { formatUtcDate } from "@/lib/utils";
import { MILESTONE_STATUS_META } from "@/lib/validations/project";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Overview",
};

export default async function DashboardPage() {
  const { workspace, workspaceId } = await requireWorkspace();
  const dal = scopedDal(workspaceId);
  const [stats, activity] = await Promise.all([
    dal.workspace.getStats(),
    dal.workspace.getRecentActivity(),
  ]);

  const clientLimitLabel =
    workspace.plan === "pro" ? "Unlimited" : `${stats.clientCount} / 3`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {workspace.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Workspace overview and live client portal activity.
          </p>
        </div>
        <Badge variant={workspace.plan === "pro" ? "default" : "secondary"}>
          {workspace.plan === "pro" ? "Pro Plan" : "Free Plan (3 clients)"}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Clients
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{stats.clientCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Plan allowance: {clientLimitLabel}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Projects
            </CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{stats.projectCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.activeProjectCount} in progress or review
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Shared Files
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{stats.assetCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Across all client projects
            </p>
          </CardContent>
        </Card>
      </div>

      {stats.clientCount === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your workspace is ready</CardTitle>
            <CardDescription>
              Add your first client to generate their passwordless Harbor portal
              link and start sharing projects, milestones, and deliverables.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/dashboard/clients">
                Add your first client
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/settings">Customize Branding</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Messages */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-slate-500" />
                  <CardTitle className="text-base">Recent Messages</CardTitle>
                </div>
                <Link
                  href="/dashboard/projects"
                  className="text-xs font-medium text-muted-foreground hover:text-slate-900 hover:underline"
                >
                  All projects
                </Link>
              </div>
              <CardDescription>
                Latest replies from your clients and team.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activity.recentMessages.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No messages yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {activity.recentMessages.map((msg) => (
                    <li key={msg.id} className="py-3">
                      <Link
                        href={`/dashboard/projects/${msg.project.id}`}
                        className="group block space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-900 group-hover:underline">
                            {msg.authorType === "client"
                              ? msg.project.client.name
                              : "You"}{" "}
                            <span className="font-normal text-muted-foreground">
                              on {msg.project.name}
                            </span>
                          </span>
                          <span className="shrink-0 text-muted-foreground">
                            {new Date(msg.createdAt).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" }
                            )}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-sm text-slate-600">
                          {msg.body}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Milestones */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-500" />
                  <CardTitle className="text-base">
                    Upcoming Milestones
                  </CardTitle>
                </div>
                <Link
                  href="/dashboard/projects"
                  className="text-xs font-medium text-muted-foreground hover:text-slate-900 hover:underline"
                >
                  View all
                </Link>
              </div>
              <CardDescription>
                Open deliverables ordered by next due date.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activity.upcomingMilestones.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  All caught up—no open milestones.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {activity.upcomingMilestones.map((m) => (
                    <li key={m.id} className="py-3">
                      <Link
                        href={`/dashboard/projects/${m.project.id}`}
                        className="group flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-medium text-slate-900 group-hover:underline">
                            {m.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {m.project.name} · {m.project.client.name}
                          </p>
                          {m.dueDate && (
                            <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              Due {formatUtcDate(m.dueDate)}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant={MILESTONE_STATUS_META[m.status].badgeVariant}
                          className="shrink-0"
                        >
                          {MILESTONE_STATUS_META[m.status].label}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
