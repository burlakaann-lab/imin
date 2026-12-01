import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getPlansStore } from "@/lib/plans/store";
import { stripeClient, syncStripeSubscription } from "@/lib/plans/stripe-premium";

/** Сюди Stripe повідомляє про підписки. Підпис перевіряємо секретом STRIPE_WEBHOOK_SECRET. */
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !process.env.STRIPE_SECRET_KEY || !signature) {
    return NextResponse.json({ error: "not configured" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    // Підпис рахується від сирого тіла, тому читаємо текст, а не JSON.
    event = stripeClient().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    await syncStripeSubscription(await getPlansStore(), event.data.object);
  }
  return NextResponse.json({ received: true });
}
