import { createServerClient } from "@/lib/supabaseClient";
import { generateEmbedding } from "./embeddings";

/**
 * Generate a conversation summary and save it to memory_summaries
 */
export async function generateConversationSummary(
  conversationId: string,
  twinId: string
): Promise<string | null> {
  try {
    const supabase = await createServerClient();

    // Get recent messages (last 20)
    const { data: messages, error: msgError } = await supabase
      .from("messages")
      .select("content, sender_type, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(20);

    if (msgError || !messages || messages.length === 0) {
      console.error("Error fetching messages for summary:", msgError);
      return null;
    }

    // Build conversation text
    const conversationText = messages
      .map((m) => {
        const sender = m.sender_type === "twin" ? "Twin" : "User";
        return `${sender}: ${m.content}`;
      })
      .join("\n");

    // Generate summary using Hugging Face (or simple extraction)
    const huggingFaceApiKey = process.env.HUGGINGFACE_API_KEY;
    let summary: string;

    if (huggingFaceApiKey) {
      try {
        const prompt = `Summarize this conversation in 2-3 sentences, highlighting key topics, interests, and connection points:\n\n${conversationText.substring(0, 2000)}`;

        const response = await fetch(
          "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3.1-70B-Instruct",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${huggingFaceApiKey}`,
            },
            body: JSON.stringify({
              inputs: `<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n\nYou are a helpful assistant that creates concise conversation summaries.<|eot_id|><|start_header_id|>user<|end_header_id|>\n\n${prompt}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`,
              parameters: {
                temperature: 0.5,
                max_new_tokens: 150,
                return_full_text: false,
              },
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          summary = data[0]?.generated_text?.trim() || generateSimpleSummary(messages);
        } else {
          summary = generateSimpleSummary(messages);
        }
      } catch (error) {
        console.error("Error generating AI summary:", error);
        summary = generateSimpleSummary(messages);
      }
    } else {
      summary = generateSimpleSummary(messages);
    }

    // Generate embedding for the summary
    const embedding = await generateEmbedding(summary);

    // Save summary to database
    const { data: summaryData, error: summaryError } = await supabase
      .from("memory_summaries")
      .insert({
        twin_id: twinId,
        summary,
      })
      .select()
      .single();

    if (summaryError) {
      console.error("Error saving summary:", summaryError);
      return null;
    }

    // TODO: Store embedding in memory_summaries table once column is added
    // ALTER TABLE memory_summaries ADD COLUMN embedding vector(384);
    // Then update the summary with embedding

    return summaryData.id;
  } catch (error) {
    console.error("Error in generateConversationSummary:", error);
    return null;
  }
}

/**
 * Generate a simple summary from messages (fallback)
 */
function generateSimpleSummary(
  messages: Array<{ content: string; sender_type: string }>
): string {
  const topics: string[] = [];
  const userMessages = messages.filter((m) => m.sender_type === "human");
  const twinMessages = messages.filter((m) => m.sender_type === "twin");

  // Extract key topics from first few messages
  userMessages.slice(0, 3).forEach((m) => {
    if (m.content.length > 10 && m.content.length < 100) {
      topics.push(m.content.substring(0, 50));
    }
  });

  return `Conversation covered: ${topics.join(", ")}. ${
    userMessages.length
  } user messages and ${twinMessages.length} twin responses exchanged.`;
}

