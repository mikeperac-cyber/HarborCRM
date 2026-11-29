"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  FileText,
  Receipt,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SidebarNavProps {
  workspaceName: string;
  workspaceSlug: string;
  brandColor: string;
  logoUrl: string | null;
  plan: "free" | "pro";
  userEmail: string;
  signOutAction: () => Promise<void>;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/clients", label: "Clients", icon: Users },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard/files", label: "Files", icon: FileText },
  { href: "/dashboard/invoices", label: "Invoices", icon: Receipt },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function SidebarNav({
  workspaceName,
  workspaceSlug,
  brandColor,
  logoUrl,
  plan,
  userEmail,
  signOutAction,
}: SidebarNavProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandMark = logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt={workspaceName}
      className="h-8 w-8 shrink-0 rounded-lg object-cover"
    />
  ) : (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
      style={{ backgroundColor: brandColor }}
    >
      {workspaceName.slice(0, 1).toUpperCase()}
    </span>
  );

  const navContent = (
    <>
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex min-w-0 items-center gap-2.5"
        >
          {brandMark}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {workspaceName}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              /{workspaceSlug}
            </p>
          </div>
        </Link>
        <Badge
          variant={plan === "pro" ? "default" : "secondary"}
          className="ml-2 uppercase"
        >
          {plan}
        </Badge>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 px-2">
          <p className="truncate text-xs font-medium text-slate-700">
            {userEmail}
          </p>
        </div>
        <form action={signOutAction}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-slate-600 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </form>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
            {workspaceName.slice(0, 1).toUpperCase()}
          </span>
          <span className="truncate text-sm font-semibold text-slate-900">
            {workspaceName}
          </span>
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop left sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        {navContent}
      </aside>
    </>
  );
}
