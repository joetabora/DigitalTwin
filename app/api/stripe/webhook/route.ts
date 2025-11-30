import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createServerClient } from "@/lib/supabaseClient";
import { verifyWebhookSignature } from "@/lib/stripe/webhookSecurity";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-11-20.acacia",
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "No signature provided" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    // Verify webhook signature (security verification)
    event = verifyWebhookSignature(body, signature, webhookSecret);
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    );
  }

  const supabase = await createServerClient();

  try {
    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        // Handle premade twin purchases
        if (session.metadata?.type === "premade_twin") {
          await handlePremadeTwinPurchase(session, supabase);
        } else {
          await handleCheckoutCompleted(session, supabase);
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaid(invoice, supabase);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription, supabase);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("Error processing webhook:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session,
  supabase: any
) {
  const clerkUserId = session.metadata?.clerk_user_id;
  const supabaseUserId = session.metadata?.supabase_user_id;

  if (!clerkUserId && !supabaseUserId) {
    console.error("No user ID in session metadata");
    return;
  }

  // Determine subscription tier from price ID
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id);
  const priceId = lineItems.data[0]?.price?.id;

  let tier: string | null = null;
  let isPaying = true;

  if (priceId) {
    if (priceId === process.env.STRIPE_BASIC_PRICE_ID) {
      tier = "basic";
    } else if (priceId === process.env.STRIPE_TWIN_PLUS_PRICE_ID) {
      tier = "twin_plus";
    } else if (priceId === process.env.STRIPE_GHOST_MODE_PRICE_ID) {
      // One-time purchase, don't set tier
      isPaying = false;
    }
  }

  // Update user in Supabase
  const updateData: any = {
    is_paying: isPaying,
  };

  if (tier) {
    updateData.subscription_tier = tier;
  }

  if (session.customer) {
    updateData.stripe_customer_id = session.customer as string;
  }

  if (session.subscription) {
    updateData.stripe_subscription_id = session.subscription as string;
  }

  const query = supabaseUserId
    ? supabase.from("users").update(updateData).eq("id", supabaseUserId)
    : supabase.from("users").update(updateData).eq("clerk_id", clerkUserId);

  const { error } = await query;

  if (error) {
    console.error("Error updating user:", error);
  } else {
    console.log(`User updated: is_paying=${isPaying}, tier=${tier}`);
  }
}

async function handleInvoicePaid(invoice: Stripe.Invoice, supabase: any) {
  const customerId = invoice.customer as string;

  // Find user by Stripe customer ID
  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (user) {
    // Ensure user is marked as paying
    await supabase
      .from("users")
      .update({ is_paying: true })
      .eq("id", user.id);
  }
}

async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription,
  supabase: any
) {
  const customerId = subscription.customer as string;

  // Find user by Stripe customer ID
  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (user) {
    // Remove subscription
    await supabase
      .from("users")
      .update({
        is_paying: false,
        subscription_tier: null,
        stripe_subscription_id: null,
      })
      .eq("id", user.id);
  }
}

async function handlePremadeTwinPurchase(
  session: Stripe.Checkout.Session,
  supabase: any
) {
  const premadeTwinId = session.metadata?.premade_twin_id;
  const userId = session.metadata?.user_id;

  if (!premadeTwinId || !userId) {
    console.error("Missing metadata for premade twin purchase");
    return;
  }

  // Get premade twin
  const { data: premadeTwin, error: twinError } = await supabase
    .from("premade_twins")
    .select("*")
    .eq("id", premadeTwinId)
    .single();

  if (twinError || !premadeTwin) {
    console.error("Premade twin not found:", twinError);
    return;
  }

  // Create test twin from template
  const { data: newTwin, error: createError } = await supabase
    .from("twins")
    .insert({
      user_id: userId,
      profile_json: {
        ...premadeTwin.profile_json,
        isTestTwin: true,
        purchasedFrom: premadeTwinId,
        purchasedAt: new Date().toISOString(),
      },
      status: "active",
    })
    .select()
    .single();

  if (createError || !newTwin) {
    console.error("Error creating test twin:", createError);
    return;
  }

  // Record purchase
  const amountTotal = session.amount_total || 0;
  await supabase.from("twin_purchases").insert({
    user_id: userId,
    premade_twin_id: premadeTwinId,
    twin_id: newTwin.id,
    price_cents: amountTotal,
    stripe_payment_intent_id: session.payment_intent as string,
  });

  console.log(`Premade twin purchased: ${premadeTwinId} -> twin ${newTwin.id}`);
}

