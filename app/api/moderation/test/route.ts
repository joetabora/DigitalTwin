import { NextRequest, NextResponse } from "next/server";
import { moderateContent } from "@/lib/moderation/moderation";

/**
 * Test endpoint for moderation
 * Useful for testing moderation without going through full chat flow
 */
export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    const result = await moderateContent(text);

    return NextResponse.json({
      text,
      moderation: result,
      flagged: result.flagged,
      category: result.category,
      confidence: result.confidence,
    });
  } catch (error: any) {
    console.error("Error testing moderation:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

