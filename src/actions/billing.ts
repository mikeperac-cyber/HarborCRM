"use server";

import { redirect } from "next/navigation";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import { getAppUrl, getStripe, isStripeConfigured } from "@/lib/stripe";

export async function createCheckoutSessionAction(): Promise<void> {
  const { user, workspace, workspaceId } = await requireWorkspace();

  if (!isStripeConfigured()) {
    redirect("/dashboard/billing?error=stripe_unconfigured");
  }

  const stripe = getStripe();
  const appUrl = getAppUrl();

  let customerId = workspace.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: workspace.name,
      metadata: {
        workspaceId,
      },
    });
    customerId = customer.id;
    await scopedDal(workspaceId).workspace.setStripeCustomerId(customerId);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: workspaceId,
    line_items: [
      {
        price: process.env.STRIPE_PRO_PRICE_ID!,
        quantity: 1,
      },
    ],
    metadata: {
      workspaceId,
    },
    subscription_data: {
      metadata: {
        workspaceId,
      },
    },
    allow_promotion_codes: true,
    success_url: `${appUrl}/dashboard/billing?status=success`,
    cancel_url: `${appUrl}/dashboard/billing?status=canceled`,
  });

  if (!session.url) {
    redirect("/dashboard/billing?error=checkout_failed");
  }

  redirect(session.url);
}

export async function createBillingPortalSessionAction(): Promise<void> {
  const { workspace } = await requireWorkspace();

  if (!process.env.STRIPE_SECRET_KEY || !workspace.stripeCustomerId) {
    redirect("/dashboard/billing?error=portal_unavailable");
  }

  const stripe = getStripe();
  const appUrl = getAppUrl();

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: workspace.stripeCustomerId,
    return_url: `${appUrl}/dashboard/billing`,
  });

  redirect(portalSession.url);
}
