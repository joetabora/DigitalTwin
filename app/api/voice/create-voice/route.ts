import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import { createVoiceClone } from "@/lib/voice/elevenlabs";
import { checkFeatureAccess } from "@/lib/subscription/checkAccess";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has Twin+ subscription (voice clone is Twin+ feature)
    const hasAccess = await checkFeatureAccess(userId, "voice_clone");
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Voice cloning requires Twin+ subscription" },
        { status: 403 }
      );
    }

    const { voiceClips, twinId } = await request.json();

    if (!voiceClips || !Array.isArray(voiceClips) || voiceClips.length < 5) {
      return NextResponse.json(
        { error: "At least 5 voice clips required" },
        { status: 400 }
      );
    }

    if (!twinId) {
      return NextResponse.json(
        { error: "Twin ID required" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    // Get voice clip URLs from database
    const { data: clips, error: clipsError } = await supabase
      .from("twin_voice_clips")
      .select("url, id")
      .eq("twin_id", twinId)
      .limit(5);

    if (clipsError || !clips || clips.length < 5) {
      return NextResponse.json(
        { error: "Voice clips not found in database" },
        { status: 404 }
      );
    }

    // Prepare audio files for ElevenLabs
    const audioFiles = clips.map((clip, index) => ({
      url: clip.url,
      name: `clip_${index + 1}.webm`,
    }));

    // Create voice clone
    const voiceName = `Twin_${twinId}_${Date.now()}`;
    const voiceId = await createVoiceClone(audioFiles, voiceName);

    // Get current profile_json
    const { data: currentTwin } = await supabase
      .from("twins")
      .select("profile_json")
      .eq("id", twinId)
      .single();

    // Store voice_id in twin record
    const currentProfile = (currentTwin?.profile_json as any) || {};
    const { error: updateError } = await supabase
      .from("twins")
      .update({
        profile_json: {
          ...currentProfile,
          elevenlabs_voice_id: voiceId,
        },
      })
      .eq("id", twinId);

    if (updateError) {
      console.error("Error storing voice_id:", updateError);
      // Don't fail - voice was created successfully
    }

    return NextResponse.json({
      voiceId,
      success: true,
    });
  } catch (error: any) {
    console.error("Error creating voice clone:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create voice clone" },
      { status: 500 }
    );
  }
}

