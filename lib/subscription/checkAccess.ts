import { createServerClient } from "@/lib/supabaseClient";

export type SubscriptionTier = "basic" | "twin_plus" | null;

export interface UserSubscription {
  isPaying: boolean;
  tier: SubscriptionTier;
}

/**
 * Check if user has access to a feature
 */
export async function checkFeatureAccess(
  userId: string,
  feature: "voice_clone" | "video_avatar"
): Promise<boolean> {
  const supabase = await createServerClient();

  const { data: user } = await supabase
    .from("users")
    .select("is_paying, subscription_tier")
    .eq("clerk_id", userId)
    .single();

  if (!user || !user.is_paying) {
    return false;
  }

  // Twin+ features require twin_plus tier
  if (feature === "voice_clone" || feature === "video_avatar") {
    return user.subscription_tier === "twin_plus";
  }

  return true;
}

/**
 * Get user's subscription status
 */
export async function getUserSubscription(
  userId: string
): Promise<UserSubscription | null> {
  const supabase = await createServerClient();

  const { data: user } = await supabase
    .from("users")
    .select("is_paying, subscription_tier")
    .eq("clerk_id", userId)
    .single();

  if (!user) {
    return null;
  }

  return {
    isPaying: user.is_paying || false,
    tier: (user.subscription_tier as SubscriptionTier) || null,
  };
}

