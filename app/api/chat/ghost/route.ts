import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import { generateRejectionMessage } from "@/lib/chat/rejection";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId, paymentIntentId } = await request.json();

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID required" },
        { status: 400 }
      );
    }

    // TODO: Verify payment with Stripe or your payment processor
    // For now, we'll assume payment is verified
    if (!paymentIntentId) {
      return NextResponse.json(
        { error: "Payment verification required" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    // Get user's twin ID
    const { data: userData } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { data: twinData } = await supabase
      .from("twins")
      .select("id")
      .eq("user_id", userData.id)
      .single();

    if (!twinData) {
      return NextResponse.json({ error: "Twin not found" }, { status: 404 });
    }

    const userTwinId = twinData.id;

    // Get conversation
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

    if (convError || !conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Determine other twin
    const isTwinA = conversation.twin_a_id === userTwinId;
    const otherTwinId = isTwinA ? conversation.twin_b_id : conversation.twin_a_id;

    // Generate polite rejection message
    const rejectionMessage = await generateRejectionMessage(otherTwinId);

    // Send rejection message as system message
    const { error: msgError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_type: "system",
        sender_id: userTwinId,
        content: rejectionMessage,
      });

    if (msgError) {
      console.error("Error sending rejection message:", msgError);
    }

    // Update conversation state to rejected
    const { error: updateError } = await supabase
      .from("conversations")
      .update({ state: "rejected" })
      .eq("id", conversationId);

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to reject conversation" },
        { status: 500 }
      );
    }

    // Record purchase in user's purchase history
    // TODO: Create purchases table if it doesn't exist
    const { error: purchaseError } = await supabase
      .from("purchases")
      .insert({
        user_id: userData.id,
        type: "ghost_mode",
        conversation_id: conversationId,
        payment_intent_id: paymentIntentId,
        amount: 9.99, // Ghost Mode price
        created_at: new Date().toISOString(),
      });

    if (purchaseError) {
      console.error("Error recording purchase:", purchaseError);
      // Don't fail the request if purchase recording fails
    }

    return NextResponse.json({
      success: true,
      message: "Ghost Mode activated. The other person will not be notified.",
    });
  } catch (error) {
    console.error("Error activating Ghost Mode:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

