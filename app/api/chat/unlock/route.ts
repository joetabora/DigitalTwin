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

    const { conversationId } = await request.json();

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID required" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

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

    // Check if both twins have approved
    if (!conversation.twin_a_approved || !conversation.twin_b_approved) {
      return NextResponse.json(
        { error: "Both twins must approve before unlocking" },
        { status: 400 }
      );
    }

    // Use the unlock helper which handles notifications
    await checkAndUnlockConversation(conversationId, supabase);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error unlocking conversation:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

