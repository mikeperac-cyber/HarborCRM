import { Check, CreditCard, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  FREE_PLAN_CLIENT_LIMIT,
  requireWorkspace,
  scopedDal,
} from "@/lib/dal";
import { isStripeConfigured, PRO_PLAN_PRICE_LABEL } from "@/lib/stripe";
import {
  createBillingPortalSessionAction,
  createCheckoutSessionAction,
} from "@/actions/billing";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Billing",
};

const FREE_FEATURES = [
  `Up to ${FREE_PLAN_CLIENT_LIMIT} active clients`,
  "Unlimited projects & milestones",
  "Signed S3/R2 file sharing",
  "Passwordless branded client portals",
];

const PRO_FEATURES = [
  "Unlimited clients",
  "Unlimited projects & milestones",
  "Signed S3/R2 file sharing",
  "Passwordless branded client portals",
  "Priority email notifications & support",
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { workspace, workspaceId } = await requireWorkspace();
  const clientCount = await scopedDal(workspaceId).clients.count();
  const params = await searchParams;

  const isPro = workspace.plan === "pro";
  const stripeReady = isStripeConfigured();
  const usagePct = isPro
    ? 100
    : Math.min(100, Math.round((clientCount / FREE_PLAN_CLIENT_LIMIT) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Billing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your Harbor subscription and client seat allowance.
          </p>
        </div>
        <Badge variant={isPro ? "default" : "secondary"} className="text-xs uppercase">
          {isPro ? "Pro Plan" : "Free Plan"}
        </Badge>
      </div>

      {params.status === "success" && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Thanks for upgrading! Your workspace plan will reflect Pro as soon as
          the Stripe webhook confirms payment.
        </div>
      )}

      {params.status === "canceled" && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          <AlertCircle className="h-4 w-4 shrink-0 text-slate-500" />
          Checkout was canceled. Your workspace remains on the{" "}
          <span className="font-medium uppercase">{workspace.plan}</span> plan.
        </div>
      )}

      {params.error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {params.error === "stripe_unconfigured"
            ? "Stripe is not configured yet. Add STRIPE_SECRET_KEY and STRIPE_PRO_PRICE_ID in .env."
            : "Could not open Stripe billing. Please verify your Stripe configuration and try again."}
        </div>
      )}

      {!stripeReady && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Configure <code>STRIPE_SECRET_KEY</code>,{" "}
            <code>STRIPE_PRO_PRICE_ID</code>, and{" "}
            <code>STRIPE_WEBHOOK_SECRET</code> in <code>.env</code> to enable
            live Stripe Checkout and subscription webhooks.
          </p>
        </div>
      )}

      {/* Usage summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Current Usage</CardTitle>
          <CardDescription>
            {isPro
              ? "You have unlimited clients on the Pro plan."
              : `You are using ${clientCount} of ${FREE_PLAN_CLIENT_LIMIT} clients included on the Free plan.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Clients</span>
            <span className="font-medium text-slate-900">
              {isPro
                ? `${clientCount} · Unlimited`
                : `${clientCount} / ${FREE_PLAN_CLIENT_LIMIT}`}
            </span>
          </div>
          {!isPro && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  clientCount >= FREE_PLAN_CLIENT_LIMIT
                    ? "bg-amber-500"
                    : "bg-slate-900"
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plan Comparison */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className={!isPro ? "border-slate-900/20" : undefined}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Free</CardTitle>
              {!isPro && <Badge variant="secondary">Current plan</Badge>}
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-semibold text-slate-900">$0</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <CardDescription>
              Ideal for solo freelancers getting started with client portals.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {FREE_FEATURES.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Button variant="outline" className="w-full" disabled>
              {!isPro ? "Active plan" : "Included in Pro"}
            </Button>
          </CardFooter>
        </Card>

        <Card className={isPro ? "border-slate-900 shadow-md" : "border-slate-300"}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="h-4 w-4 text-slate-900" />
                Pro
              </CardTitle>
              {isPro ? (
                <Badge>Current plan</Badge>
              ) : (
                <Badge variant="outline">Recommended</Badge>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-semibold text-slate-900">$19</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <CardDescription>
              For growing freelancers and small agencies with unlimited clients.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {PRO_FEATURES.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            {isPro ? (
              <form action={createBillingPortalSessionAction} className="w-full">
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                  disabled={!workspace.stripeCustomerId || !process.env.STRIPE_SECRET_KEY}
                >
                  <CreditCard className="h-4 w-4" />
                  Manage subscription in Stripe
                </Button>
              </form>
            ) : (
              <form action={createCheckoutSessionAction} className="w-full">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={!stripeReady}
                >
                  <Sparkles className="h-4 w-4" />
                  Upgrade to Pro ({PRO_PLAN_PRICE_LABEL})
                </Button>
              </form>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
