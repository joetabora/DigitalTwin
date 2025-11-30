import { createServerClient } from "@/lib/supabaseClient";

/**
 * Get relevant memory summaries using vector similarity search
 */
export async function getMemorySummaries(
  twinId: string,
  limit: number = 4
): Promise<Array<{ id: string; summary: string; created_at: string }>> {
  try {
    const supabase = await createServerClient();

    // For now, get most recent summaries
    // TODO: Implement vector similarity search once embeddings are stored in memory_summaries
    const { data, error } = await supabase
      .from("memory_summaries")
      .select("id, summary, created_at")
      .eq("twin_id", twinId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("Error fetching memory summaries:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getMemorySummaries:", error);
    return [];
  }
}

/**
 * Vector similarity search for memory summaries
 * This will be implemented once we add embeddings to memory_summaries table
 */
export async function searchMemorySummaries(
  twinId: string,
  queryEmbedding: number[],
  limit: number = 4
): Promise<Array<{ id: string; summary: string; created_at: string }>> {
  try {
    const supabase = await createServerClient();

    // Convert embedding array to pgvector format
    const embeddingStr = `[${queryEmbedding.join(",")}]`;

    // Use pgvector cosine similarity search
    const { data, error } = await supabase.rpc("search_memory_summaries", {
      p_twin_id: twinId,
      p_query_embedding: embeddingStr,
      p_limit: limit,
    });

    if (error) {
      console.error("Error in vector search:", error);
      // Fallback to recent summaries
      return getMemorySummaries(twinId, limit);
    }

    return data || [];
  } catch (error) {
    console.error("Error in searchMemorySummaries:", error);
    // Fallback to recent summaries
    return getMemorySummaries(twinId, limit);
  }
}

