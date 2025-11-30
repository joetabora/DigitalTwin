import { createServerClient } from "@/lib/supabaseClient";
import { sendUnlockNotifications } from "./notifications";

/**
 * Check if both twins have approved and unlock conversation
 * Sends notifications to both users
 */
export async function checkAndUnlockConversation(
  conversationId: string,
  supabase: any
): Promise<void> {
  try {
    // Get conversation
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

    if (convError || !conversation) {
      console.error("Error fetching conversation:", convError);
      return;
    }

    // Get twin A and B separately
    const { data: twinA } = await supabase
      .from("twins")
      .select("user_id")
      .eq("id", conversation.twin_a_id)
      .single();

    const { data: twinB } = await supabase
      .from("twins")
      .select("user_id")
      .eq("id", conversation.twin_b_id)
      .single();

    if (convError || !conversation) {
      console.error("Error fetching conversation:", convError);
      return;
    }

    // Check if both approved
    if (!conversation.twin_a_approved || !conversation.twin_b_approved) {
      return; // Not ready to unlock
    }

    // Update conversation state to unlocked
    const { error: updateError } = await supabase
      .from("conversations")
      .update({ state: "unlocked" })
      .eq("id", conversationId);

    if (updateError) {
      console.error("Error unlocking conversation:", updateError);
      return;
    }

    if (!twinA || !twinB) {
      console.error("Error fetching twins");
      return;
    }

    // Get user IDs for both twins
    const { data: userA } = await supabase
      .from("users")
      .select("clerk_id, email")
      .eq("id", twinA.user_id)
      .single();

    const { data: userB } = await supabase
      .from("users")
      .select("clerk_id, email")
      .eq("id", twinB.user_id)
      .single();

    // Send notifications to both users
    if (userA && userB) {
      await sendUnlockNotifications(
        conversationId,
        userA.clerk_id,
        userB.clerk_id,
        userA.email,
        userB.email
      );
    }
  } catch (error) {
    console.error("Error in checkAndUnlockConversation:", error);
  }
}

