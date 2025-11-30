import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import { createVideoAvatar, waitForVideoCompletion } from "@/lib/video/heygen";
import { checkVideoRateLimit, recordVideoGeneration } from "@/lib/video/rateLimit";
import { checkFeatureAccess } from "@/lib/subscription/checkAccess";
import { synthesizeSpeech } from "@/lib/voice/elevenlabs";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has Twin+ subscription (video avatar is Twin+ feature)
    const hasAccess = await checkFeatureAccess(userId, "video_avatar");
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Video avatars require Twin+ subscription" },
        { status: 403 }
      );
    }

    // Check rate limit (Twin+ users bypass this, but we still check)
    const rateLimit = await checkVideoRateLimit(userId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded",
          remaining: rateLimit.remaining,
          resetAt: rateLimit.resetAt,
        },
        { status: 429 }
      );
    }

    const { text, voiceId, audioUrl, twinId, messageId, avatarId } =
      await request.json();

    if (!text && !audioUrl) {
      return NextResponse.json(
        { error: "Text or audioUrl required" },
        { status: 400 }
      );
    }

    if (!voiceId && !audioUrl) {
      return NextResponse.json(
        { error: "voiceId required when using text" },
        { status: 400 }
      );
    }

    // Validate text length (max 20 seconds of speech, ~300 characters)
    if (text && text.length > 300) {
      return NextResponse.json(
        { error: "Text too long. Maximum 300 characters (about 20 seconds)" },
        { status: 400 }
      );
    }

    let finalVoiceId = voiceId;
    let finalText = text;

    // If audioUrl provided, we need to extract text or use it directly
    // For now, we'll require text + voiceId for HeyGen
    if (audioUrl && !text) {
      return NextResponse.json(
        { error: "Text is required for video generation" },
        { status: 400 }
      );
    }

    // If we have text but no voiceId, get it from twin
    if (text && !voiceId && twinId) {
      const supabase = await createServerClient();
      const { data: twin } = await supabase
        .from("twins")
        .select("profile_json")
        .eq("id", twinId)
        .single();

      if (twin) {
        finalVoiceId = (twin.profile_json as any)?.elevenlabs_voice_id;
        if (!finalVoiceId) {
          return NextResponse.json(
            { error: "Voice clone not found for this twin" },
            { status: 400 }
          );
        }
      }
    }

    if (!finalVoiceId || !finalText) {
      return NextResponse.json(
        { error: "voiceId and text are required" },
        { status: 400 }
      );
    }

    // Create video with HeyGen
    const videoResponse = await createVideoAvatar(
      finalText,
      finalVoiceId,
      avatarId
    );

    // Wait for video to complete (with timeout)
    let videoUrl: string;
    try {
      videoUrl = await waitForVideoCompletion(videoResponse.video_id, 30);
    } catch (error: any) {
      // If timeout, return video_id for polling
      return NextResponse.json({
        videoId: videoResponse.video_id,
        status: "processing",
        message: "Video is being generated. Poll /api/video/status for completion.",
      });
    }

    // Record video generation for rate limiting
    await recordVideoGeneration(userId, videoResponse.video_id);

    // Update message with video URL if messageId provided
    if (messageId) {
      const supabase = await createServerClient();
      await supabase
        .from("messages")
        .update({ video_url: videoUrl })
        .eq("id", messageId);
    }

    return NextResponse.json({
      videoId: videoResponse.video_id,
      videoUrl,
      status: "completed",
      success: true,
    });
  } catch (error: any) {
    console.error("Error generating video:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate video" },
      { status: 500 }
    );
  }
}

