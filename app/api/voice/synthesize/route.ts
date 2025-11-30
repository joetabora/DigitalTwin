import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";
import { synthesizeSpeech } from "@/lib/voice/elevenlabs";
import { checkFeatureAccess } from "@/lib/subscription/checkAccess";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has Twin+ subscription
    const hasAccess = await checkFeatureAccess(userId, "voice_clone");
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Voice synthesis requires Twin+ subscription" },
        { status: 403 }
      );
    }

    const { text, twinId } = await request.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Text is required" },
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

    // Get voice_id from twin profile
    const { data: twin, error: twinError } = await supabase
      .from("twins")
      .select("profile_json")
      .eq("id", twinId)
      .single();

    if (twinError || !twin) {
      return NextResponse.json(
        { error: "Twin not found" },
        { status: 404 }
      );
    }

    const voiceId = (twin.profile_json as any)?.elevenlabs_voice_id;

    if (!voiceId) {
      return NextResponse.json(
        { error: "Voice clone not created for this twin. Please create voice clone first." },
        { status: 400 }
      );
    }

    // Synthesize speech
    const audioBuffer = await synthesizeSpeech(voiceId, text);

    // Upload to Supabase Storage
    const fileName = `synthesized_${Date.now()}.mp3`;
    const filePath = `twins/voice/synthesized/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("twins")
      .upload(filePath, Buffer.from(audioBuffer), {
        cacheControl: "3600",
        upsert: false,
        contentType: "audio/mpeg",
      });

    if (uploadError) {
      console.error("Error uploading synthesized audio:", uploadError);
      return NextResponse.json(
        { error: "Failed to upload synthesized audio" },
        { status: 500 }
      );
    }

    // Get signed URL (valid for 1 hour)
    const {
      data: { signedUrl },
      error: urlError,
    } = await supabase.storage
      .from("twins")
      .createSignedUrl(filePath, 3600); // 1 hour expiry

    if (urlError || !signedUrl) {
      return NextResponse.json(
        { error: "Failed to generate signed URL" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      audioUrl: signedUrl,
      success: true,
    });
  } catch (error: any) {
    console.error("Error synthesizing speech:", error);
    return NextResponse.json(
      { error: error.message || "Failed to synthesize speech" },
      { status: 500 }
    );
  }
}

