import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getVideoStatus } from "@/lib/video/heygen";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const videoId = searchParams.get("videoId");

    if (!videoId) {
      return NextResponse.json(
        { error: "videoId required" },
        { status: 400 }
      );
    }

    const status = await getVideoStatus(videoId);

    return NextResponse.json({
      videoId: status.video_id,
      status: status.status,
      videoUrl: status.video_url,
    });
  } catch (error: any) {
    console.error("Error getting video status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get video status" },
      { status: 500 }
    );
  }
}

