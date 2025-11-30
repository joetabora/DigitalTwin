import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabaseClient";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { photos, voiceClips, answers, is18Plus, summary } = body;

    // Validate required fields
    if (!photos || photos.length < 8 || photos.length > 20) {
      return NextResponse.json(
        { error: "Please upload 8-20 photos" },
        { status: 400 }
      );
    }

    if (!voiceClips || voiceClips.length !== 5) {
      return NextResponse.json(
        { error: "Please provide 5 voice clips" },
        { status: 400 }
      );
    }

    if (!summary || summary.length < 50) {
      return NextResponse.json(
        { error: "Summary must be at least 50 characters" },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    // Get or create user record
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    let user_id: string;

    if (userError || !userData) {
      // Create user if doesn't exist
      const { data: newUser, error: createError } = await supabase
        .from("users")
        .insert({
          clerk_id: userId,
          email: "", // You might want to get this from Clerk
        })
        .select("id")
        .single();

      if (createError || !newUser) {
        return NextResponse.json(
          { error: "Failed to create user" },
          { status: 500 }
        );
      }

      user_id = newUser.id;
    } else {
      user_id = userData.id;
    }

    // Create twin record
    const profileJson = {
      summary,
      is18Plus,
      createdAt: new Date().toISOString(),
    };

    const { data: twin, error: twinError } = await supabase
      .from("twins")
      .insert({
        user_id,
        profile_json: profileJson,
        status: "draft",
      })
      .select("id")
      .single();

    if (twinError || !twin) {
      return NextResponse.json(
        { error: "Failed to create twin" },
        { status: 500 }
      );
    }

    const twinId = twin.id;

    // Insert photos
    if (photos.length > 0) {
      const photoRecords = photos.map((photo: { storagePath: string }) => ({
        twin_id: twinId,
        storage_path: photo.storagePath,
        meta: {},
      }));

      const { error: photosError } = await supabase
        .from("twin_photos")
        .insert(photoRecords);

      if (photosError) {
        console.error("Error inserting photos:", photosError);
      }
    }

    // Insert voice clips
    if (voiceClips.length > 0) {
      const voiceRecords = voiceClips.map(
        (clip: { storagePath?: string; url?: string }) => ({
          twin_id: twinId,
          url: clip.url || "",
          meta: {},
        })
      );

      const { error: voiceError } = await supabase
        .from("twin_voice_clips")
        .insert(voiceRecords);

      if (voiceError) {
        console.error("Error inserting voice clips:", voiceError);
      }
    }

    // Insert Q&A answers
    const answerRecords = Object.values(answers).map(
      (answer: any) => ({
        twin_id: twinId,
        q_key: answer.q_key,
        answer: Array.isArray(answer.answer)
          ? JSON.stringify(answer.answer)
          : answer.answer,
      })
    );

    if (answerRecords.length > 0) {
      const { error: answersError } = await supabase
        .from("twin_questions_answers")
        .insert(answerRecords);

      if (answersError) {
        console.error("Error inserting answers:", answersError);
      }
    }

    // Update twin status to active
    const { error: updateError } = await supabase
      .from("twins")
      .update({ status: "active" })
      .eq("id", twinId);

    if (updateError) {
      console.error("Error updating twin status:", updateError);
    }

    return NextResponse.json({ twinId, success: true });
  } catch (error) {
    console.error("Error submitting training:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

