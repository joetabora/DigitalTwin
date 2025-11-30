import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // TODO: Check if user is admin
    // For now, allow any authenticated user (add admin check later)

    const { itemId, action, notes } = await request.json();

    if (!itemId || !action) {
      return NextResponse.json(
        { error: "itemId and action required" },
        { status: 400 }
      );
    }

    if (!["approved", "rejected"].includes(action)) {
      return NextResponse.json(
        { error: "Action must be 'approved' or 'rejected'" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    // Get user's Supabase ID
    const { data: userData } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    // Update moderation queue item
    const { error } = await supabase
      .from("moderation_queue")
      .update({
        status: action,
        reviewed_by: userData?.id || null,
        reviewed_at: new Date().toISOString(),
        notes: notes || null,
      })
      .eq("id", itemId);

    if (error) {
      return NextResponse.json(
        { error: "Failed to update moderation item" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error reviewing moderation item:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

