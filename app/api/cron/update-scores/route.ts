import { NextRequest, NextResponse } from "next/server";
import { updateAllTwinScores } from "@/lib/analytics/twinScore";

/**
 * Cron job endpoint to update twin scores daily
 * 
 * Set up in Vercel Cron or external cron service:
 * - URL: https://your-domain.com/api/cron/update-scores
 * - Schedule: Daily at 2 AM UTC
 * - Headers: Authorization: Bearer YOUR_CRON_SECRET
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (optional but recommended)
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Update all twin scores
    await updateAllTwinScores();

    return NextResponse.json({
      success: true,
      message: "Twin scores updated successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Error updating twin scores:", error);
    return NextResponse.json(
      {
        error: "Failed to update twin scores",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

