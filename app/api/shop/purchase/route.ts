import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-11-20.acacia",
});

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { premadeTwinId } = await request.json();

    if (!premadeTwinId) {
      return NextResponse.json(
        { error: "premadeTwinId required" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    // Get premade twin
    const { data: premadeTwin, error: twinError } = await supabase
      .from("premade_twins")
      .select("*")
      .eq("id", premadeTwinId)
      .eq("is_active", true)
      .single();

    if (twinError || !premadeTwin) {
      return NextResponse.json(
        { error: "Premade twin not found" },
        { status: 404 }
      );
    }

    // Get user's Supabase ID
    const { data: userData } = await supabase
      .from("users")
      .select("id, stripe_customer_id")
      .eq("clerk_id", userId)
      .single();

    if (!userData) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Create Stripe Checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: userData.stripe_customer_id || undefined,
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Premade Twin: ${premadeTwin.name}`,
              description: premadeTwin.description || undefined,
            },
            unit_amount: premadeTwin.price_cents,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${request.nextUrl.origin}/shop/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${request.nextUrl.origin}/shop/${premadeTwinId}`,
      metadata: {
        type: "premade_twin",
        premade_twin_id: premadeTwinId,
        user_id: userData.id,
      },
    });

    return NextResponse.json({
      checkoutUrl: checkoutSession.url,
      sessionId: checkoutSession.id,
    });
  } catch (error: any) {
    console.error("Error creating purchase:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process purchase" },
      { status: 500 }
    );
  }
}

