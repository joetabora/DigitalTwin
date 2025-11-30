/**
 * Webhook Security Verification Example
 * 
 * This demonstrates how to verify Stripe webhook signatures
 * to ensure requests are authentic and haven't been tampered with.
 */

import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-11-20.acacia",
});

/**
 * Verify webhook signature
 * 
 * This is the security verification code used in the webhook handler.
 * It ensures that:
 * 1. The request is from Stripe (not a malicious actor)
 * 2. The payload hasn't been modified in transit
 * 3. The webhook secret matches
 */
export function verifyWebhookSignature(
  body: string,
  signature: string,
  webhookSecret: string
): Stripe.Event {
  try {
    // Construct and verify the event
    // This throws an error if the signature is invalid
    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    );

    return event;
  } catch (err: any) {
    // Signature verification failed
    // This could mean:
    // - The request is not from Stripe
    // - The webhook secret is incorrect
    // - The payload was modified
    throw new Error(`Webhook signature verification failed: ${err.message}`);
  }
}

/**
 * Example usage in webhook handler:
 * 
 * ```typescript
 * export async function POST(request: NextRequest) {
 *   const body = await request.text();
 *   const signature = request.headers.get("stripe-signature");
 * 
 *   if (!signature) {
 *     return NextResponse.json(
 *       { error: "No signature provided" },
 *       { status: 400 }
 *     );
 *   }
 * 
 *   let event: Stripe.Event;
 * 
 *   try {
 *     // Verify webhook signature
 *     event = verifyWebhookSignature(
 *       body,
 *       signature,
 *       process.env.STRIPE_WEBHOOK_SECRET!
 *     );
 *   } catch (err: any) {
 *     console.error("Webhook verification failed:", err.message);
 *     return NextResponse.json(
 *       { error: `Webhook Error: ${err.message}` },
 *       { status: 400 }
 *     );
 *   }
 * 
 *   // Process verified event...
 * }
 * ```
 */

