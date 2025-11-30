/**
 * Generate embeddings for text using Hugging Face Inference API
 * Uses a free embedding model
 */

export async function generateEmbedding(
  text: string
): Promise<number[] | null> {
  try {
    const huggingFaceApiKey = process.env.HUGGINGFACE_API_KEY;

    if (!huggingFaceApiKey) {
      console.warn("Hugging Face API key not set, skipping embedding generation");
      return null;
    }

    // Use a free embedding model (sentence-transformers)
    const response = await fetch(
      "https://api-inference.huggingface.co/models/sentence-transformers/all-MiniLM-L6-v2",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${huggingFaceApiKey}`,
        },
        body: JSON.stringify({
          inputs: text,
        }),
      }
    );

    if (!response.ok) {
      console.error("Error generating embedding:", await response.text());
      return null;
    }

    const data = await response.json();
    return data[0] || null;
  } catch (error) {
    console.error("Error in generateEmbedding:", error);
    return null;
  }
}

/**
 * Generate embedding for memory summary and store it
 */
export async function generateAndStoreMemoryEmbedding(
  summaryId: string,
  summary: string
): Promise<void> {
  try {
    const embedding = await generateEmbedding(summary);
    if (!embedding) return;

    // Note: You'll need to add an embedding column to memory_summaries table
    // ALTER TABLE memory_summaries ADD COLUMN embedding vector(384);
    // This uses all-MiniLM-L6-v2 which produces 384-dimensional vectors

    // For now, we'll just log it
    console.log("Generated embedding for summary:", summaryId);
  } catch (error) {
    console.error("Error generating memory embedding:", error);
  }
}

