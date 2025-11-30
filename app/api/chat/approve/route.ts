import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import { checkAndUnlockConversation } from "@/lib/chat/unlock";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId, otherTwinId } = await request.json();

    if (!conversationId || !otherTwinId) {
      return NextResponse.json(
        { error: "Conversation ID and other twin ID required" },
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

    // Determine which approval field to update
    const isTwinA = conversation.twin_a_id === userTwinId;
    const approvalField = isTwinA ? "twin_a_approved" : "twin_b_approved";

    // Update approval
    const { data: updatedConv, error: updateError } = await supabase
      .from("conversations")
      .update({ [approvalField]: true })
      .eq("id", conversationId)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update approval" },
        { status: 500 }
      );
    }

    // Check if both twins have approved and unlock if so
    if (updatedConv.twin_a_approved && updatedConv.twin_b_approved) {
      await checkAndUnlockConversation(conversationId, supabase);
    }

    return NextResponse.json({ success: true, conversation: updatedConv });
  } catch (error) {
    console.error("Error approving twin:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

