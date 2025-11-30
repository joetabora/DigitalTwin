/**
 * HeyGen Video Avatar Generation - Sample Code
 * 
 * This file demonstrates how to use the video generation API
 */

/**
 * Example 1: Generate video from text and voice
 */
export async function exampleGenerateVideo(
  text: string,
  voiceId: string,
  twinId: string,
  messageId: string
) {
  const response = await fetch("/api/video/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text, // Max 300 characters (20 seconds)
      voiceId, // ElevenLabs voice ID
      twinId,
      messageId, // Optional: to update message with video URL
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }

  const data = await response.json();

  if (data.status === "processing") {
    // Poll for completion
    return await pollVideoStatus(data.videoId);
  }

  return data.videoUrl;
}

/**
 * Example 2: Poll for video completion
 */
async function pollVideoStatus(videoId: string): Promise<string> {
  const maxAttempts = 15; // 30 seconds
  let attempts = 0;

  while (attempts < maxAttempts) {
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2 seconds

    const response = await fetch(`/api/video/status?videoId=${videoId}`);
    const { status, videoUrl } = await response.json();

    if (status === "completed" && videoUrl) {
      return videoUrl;
    }

    if (status === "failed") {
      throw new Error("Video generation failed");
    }

    attempts++;
  }

  throw new Error("Video generation timeout");
}

/**
 * Example 3: Complete chat flow with video
 */
export async function exampleChatWithVideo(
  twinId: string,
  llmResponse: string
): Promise<{ text: string; videoUrl: string | null }> {
  // Check if user has Twin+ subscription
  const subscriptionResponse = await fetch("/api/subscription/status");
  const subscription = await subscriptionResponse.json();

  if (subscription?.tier !== "twin_plus") {
    // Return text only
    return { text: llmResponse, videoUrl: null };
  }

  // Generate video (if text is short enough)
  if (llmResponse.length <= 300) {
    try {
      const videoUrl = await exampleGenerateVideo(
        llmResponse,
        "elevenlabs_voice_id", // Get from twin profile
        twinId,
        "message_id"
      );
      return { text: llmResponse, videoUrl };
    } catch (error) {
      console.error("Video generation failed:", error);
      // Fallback to text only
    }
  }

  return { text: llmResponse, videoUrl: null };
}

/**
 * Example 4: Server-side HeyGen API call (direct)
 * 
 * This shows the raw HeyGen API integration
 */
export async function exampleDirectHeyGenCall(
  text: string,
  voiceId: string,
  apiKey: string
) {
  const response = await fetch("https://api.heygen.com/v1/video/generate", {
    method: "POST",
    headers: {
      "X-Api-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      video_inputs: [
        {
          character: {
            type: "avatar",
            avatar_id: "default_avatar_id",
          },
          voice: {
            type: "text",
            input_text: text,
            voice_id: voiceId,
          },
        },
      ],
      dimension: {
        width: 1280,
        height: 720,
      },
      aspect_ratio: "16:9",
      test: false,
    }),
  });

  if (!response.ok) {
    throw new Error("HeyGen API error");
  }

  const data = await response.json();
  return data.video_id;
}

