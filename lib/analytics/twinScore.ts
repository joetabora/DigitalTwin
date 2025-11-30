import { createServerClient } from "@/lib/supabaseClient";

/**
 * Calculate Twin Score for a twin
 * Score = (unlocked_conversations / total_conversations) * 100
 * Only counts conversations from the last 30 days
 */
export async function calculateTwinScore(twinId: string): Promise<{
  score: number;
  totalConversations: number;
  unlockedConversations: number;
}> {
  const supabase = await createServerClient();

  // Get date range (last 30 days)
  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);

  // Get all conversations for this twin in the last 30 days
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, state, created_at")
    .or(`twin_a_id.eq.${twinId},twin_b_id.eq.${twinId}`)
    .gte("created_at", periodStart.toISOString())
    .lte("created_at", periodEnd.toISOString());

  if (error) {
    console.error("Error calculating twin score:", error);
    return {
      score: 0,
      totalConversations: 0,
      unlockedConversations: 0,
    };
  }

  const totalConversations = conversations?.length || 0;
  const unlockedConversations =
    conversations?.filter((c) => c.state === "unlocked").length || 0;

  // Calculate score (percentage)
  const score =
    totalConversations > 0
      ? (unlockedConversations / totalConversations) * 100
      : 0;

  return {
    score: Math.round(score * 100) / 100, // Round to 2 decimal places
    totalConversations,
    unlockedConversations,
  };
}

/**
 * Update twin stats for all active twins
 */
export async function updateAllTwinScores(): Promise<void> {
  const supabase = await createServerClient();

  // Get all active twins
  const { data: twins, error } = await supabase
    .from("twins")
    .select("id")
    .eq("status", "active");

  if (error || !twins) {
    console.error("Error fetching twins:", error);
    return;
  }

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);

  // Calculate and update scores for each twin
  for (const twin of twins) {
    const stats = await calculateTwinScore(twin.id);

    // Upsert twin_stats
    await supabase.from("twin_stats").upsert(
      {
        twin_id: twin.id,
        score: stats.score,
        total_conversations: stats.totalConversations,
        unlocked_conversations: stats.unlockedConversations,
        period_start: periodStart.toISOString().split("T")[0],
        period_end: periodEnd.toISOString().split("T")[0],
        last_updated: new Date().toISOString(),
      },
      {
        onConflict: "twin_id,period_start,period_end",
      }
    );
  }
}

/**
 * Get current twin score (from twin_stats table)
 */
export async function getTwinScore(twinId: string): Promise<number> {
  const supabase = await createServerClient();

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);

  const { data } = await supabase
    .from("twin_stats")
    .select("score")
    .eq("twin_id", twinId)
    .eq("period_start", periodStart.toISOString().split("T")[0])
    .eq("period_end", periodEnd.toISOString().split("T")[0])
    .single();

  return data?.score || 0;
}

