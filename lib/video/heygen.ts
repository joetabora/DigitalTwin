/**
 * HeyGen API integration for video avatar generation
 * All API keys are stored server-side only
 */

const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
const HEYGEN_API_URL = "https://api.heygen.com/v1";

export interface HeyGenVideoResponse {
  video_id: string;
  status: string;
  video_url?: string;
}

/**
 * Create a lip-synced video avatar from text and voice
 */
export async function createVideoAvatar(
  text: string,
  voiceId: string,
  avatarId?: string
): Promise<HeyGenVideoResponse> {
  if (!HEYGEN_API_KEY) {
    throw new Error("HEYGEN_API_KEY not configured");
  }

  // Use default avatar if not provided
  const defaultAvatarId = avatarId || process.env.HEYGEN_DEFAULT_AVATAR_ID || "";

  // Create video task
  const response = await fetch(`${HEYGEN_API_URL}/video/generate`, {
    method: "POST",
    headers: {
      "X-Api-Key": HEYGEN_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      video_inputs: [
        {
          character: {
            type: "avatar",
            avatar_id: defaultAvatarId,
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
    const error = await response.text();
    throw new Error(`HeyGen API error: ${error}`);
  }

  const data = await response.json();
  return data;
}

/**
 * Check video generation status
 */
export async function getVideoStatus(
  videoId: string
): Promise<HeyGenVideoResponse> {
  if (!HEYGEN_API_KEY) {
    throw new Error("HEYGEN_API_KEY not configured");
  }

  const response = await fetch(`${HEYGEN_API_URL}/video/${videoId}`, {
    headers: {
      "X-Api-Key": HEYGEN_API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to get video status");
  }

  return await response.json();
}

/**
 * Poll for video completion (max 20 seconds)
 */
export async function waitForVideoCompletion(
  videoId: string,
  maxWaitSeconds: number = 20
): Promise<string> {
  const startTime = Date.now();
  const maxWait = maxWaitSeconds * 1000;

  while (Date.now() - startTime < maxWait) {
    const status = await getVideoStatus(videoId);

    if (status.status === "completed" && status.video_url) {
      return status.video_url;
    }

    if (status.status === "failed") {
      throw new Error("Video generation failed");
    }

    // Wait 2 seconds before checking again
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error("Video generation timeout");
}

