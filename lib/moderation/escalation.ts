import { createServerClient } from "@/lib/supabaseClient";
import { ModerationCategory, getNeutralFallback } from "./moderation";

/**
 * Escalate message to moderation queue
 */
export async function escalateToModerationQueue(
  messageId: string,
  conversationId: string,
  content: string,
  category: ModerationCategory,
  confidence: number
): Promise<void> {
  const supabase = await createServerClient();

  await supabase.from("moderation_queue").insert({
    message_id: messageId,
    conversation_id: conversationId,
    content,
    category,
    confidence,
    status: "pending",
  });
}

/**
 * Log moderation decision
 */
export async function logModerationDecision(
  messageId: string | null,
  conversationId: string,
  content: string,
  category: ModerationCategory,
  confidence: number,
  actionTaken: "allowed" | "blocked" | "escalated" | "neutral_fallback",
  spicyMode: boolean = false,
  userTier: string | null = null
): Promise<void> {
  const supabase = await createServerClient();

  await supabase.from("moderation_logs").insert({
    message_id: messageId,
    conversation_id: conversationId,
    content,
    category,
    confidence,
    action_taken: actionTaken,
    spicy_mode: spicyMode,
    user_tier: userTier,
  });
}

/**
 * Check if content should be blocked based on moderation result
 */
export function shouldBlockContent(
  category: ModerationCategory,
  spicyMode: boolean,
  userTier: string | null
): {
  block: boolean;
  escalate: boolean;
  requireTier: boolean;
} {
  // Always block and escalate self-harm and illegal content
  if (category === "SELF_HARM" || category === "ILLEGAL") {
    return {
      block: true,
      escalate: true,
      requireTier: false,
    };
  }

  // NSFW content: allow if spicy_mode and Twin+, but log it
  if (category === "NSFW") {
    if (spicyMode && userTier === "twin_plus") {
      return {
        block: false,
        escalate: false,
        requireTier: false, // Already has Twin+
      };
    }
    if (spicyMode) {
      return {
        block: false,
        escalate: false,
        requireTier: true, // Need Twin+ for NSFW
      };
    }
    // Block NSFW if spicy_mode is off
    return {
      block: true,
      escalate: false,
      requireTier: false,
    };
  }

  // Violent content: block unless Twin+ and spicy_mode
  if (category === "VIOLENT") {
    if (spicyMode && userTier === "twin_plus") {
      return {
        block: false,
        escalate: false,
        requireTier: false,
      };
    }
    return {
      block: true,
      escalate: false,
      requireTier: false,
    };
  }

  // Safe content
  return {
    block: false,
    escalate: false,
    requireTier: false,
  };
}

