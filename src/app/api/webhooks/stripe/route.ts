import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { syncWorkspaceSubscription } from "@/lib/dal";

export const runtime = "nodejs";

function extractId(
  value: string | { id: string } | null | undefined
): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  let event: Stripe.Event;

  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("[webhooks/stripe] Signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription") {
          const workspaceId =
            session.metadata?.workspaceId || session.client_reference_id;
          const stripeCustomerId = extractId(session.customer);
          const stripeSubId = extractId(session.subscription);

          await syncWorkspaceSubscription({
            workspaceId,
            stripeCustomerId,
            stripeSubId,
            plan: "pro",
          });
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const workspaceId = sub.metadata?.workspaceId;
        const stripeCustomerId = extractId(sub.customer);
        const isActive = sub.status === "active" || sub.status === "trialing";

        await syncWorkspaceSubscription({
          workspaceId,
          stripeCustomerId,
          stripeSubId: isActive ? sub.id : null,
          plan: isActive ? "pro" : "free",
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const workspaceId = sub.metadata?.workspaceId;
        const stripeCustomerId = extractId(sub.customer);

        await syncWorkspaceSubscription({
          workspaceId,
          stripeCustomerId,
          stripeSubId: null,
          plan: "free",
        });
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error(`[webhooks/stripe] Error handling ${event.type}:`, err);
    return NextResponse.json(
      { error: "Webhook handler failed." },
      { status: 500 }
    );
  }
}
