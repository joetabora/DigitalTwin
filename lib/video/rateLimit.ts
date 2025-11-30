import { createServerClient } from "@/lib/supabaseClient";

/**
 * Rate limiting for video generation
 * Free tier: 5 videos per day
 * Twin+ tier: Unlimited
 */

const FREE_TIER_LIMIT = 5; // videos per day
const RATE_LIMIT_WINDOW = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date | null;
}

/**
 * Check if user can generate a video
 */
export async function checkVideoRateLimit(
  userId: string
): Promise<RateLimitResult> {
  const supabase = await createServerClient();

  // Check subscription tier
  const { data: user } = await supabase
    .from("users")
    .select("subscription_tier")
    .eq("clerk_id", userId)
    .single();

  // Twin+ users have unlimited access
  if (user?.subscription_tier === "twin_plus") {
    return {
      allowed: true,
      remaining: -1, // -1 means unlimited
      resetAt: null,
    };
  }

  const supabase = await createServerClient();

  // Get user's video generation count for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: videos, error } = await supabase
    .from("video_generations")
    .select("id")
    .eq("user_id", userId)
    .gte("created_at", today.toISOString());

  if (error) {
    console.error("Error checking rate limit:", error);
    // Allow on error to not block users
    return {
      allowed: true,
      remaining: FREE_TIER_LIMIT,
      resetAt: new Date(today.getTime() + RATE_LIMIT_WINDOW),
    };
  }

  const count = videos?.length || 0;
  const remaining = Math.max(0, FREE_TIER_LIMIT - count);
  const resetAt = new Date(today.getTime() + RATE_LIMIT_WINDOW);

  return {
    allowed: remaining > 0,
    remaining,
    resetAt,
  };
}

/**
 * Record a video generation (for rate limiting)
 */
export async function recordVideoGeneration(
  userId: string,
  videoId: string
): Promise<void> {
  const supabase = await createServerClient();

  // Get user's Supabase ID
  const { data: userData } = await supabase
    .from("users")
    .select("id")
    .eq("clerk_id", userId)
    .single();

  if (!userData) {
    return;
  }

  await supabase.from("video_generations").insert({
    user_id: userData.id,
    video_id: videoId,
    created_at: new Date().toISOString(),
  });
}

