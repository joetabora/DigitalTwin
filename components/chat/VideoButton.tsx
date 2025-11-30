"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Video, Loader2 } from "lucide-react";

interface VideoButtonProps {
  messageId: string;
  text: string;
  twinId: string;
  onVideoGenerated: (videoUrl: string) => void;
}

export function VideoButton({
  messageId,
  text,
  twinId,
  onVideoGenerated,
}: VideoButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateVideo = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/video/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          twinId,
          messageId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate video");
      }

      const data = await response.json();

      if (data.status === "processing") {
        // Poll for completion
        await pollVideoStatus(data.videoId, messageId);
      } else if (data.videoUrl) {
        onVideoGenerated(data.videoUrl);
      }
    } catch (err: any) {
      console.error("Error generating video:", err);
      setError(err.message || "Failed to generate video");
    } finally {
      setLoading(false);
    }
  };

  const pollVideoStatus = async (videoId: string, msgId: string) => {
    const maxAttempts = 15; // 30 seconds total (2s intervals)
    let attempts = 0;

    const poll = async (): Promise<void> => {
      if (attempts >= maxAttempts) {
        throw new Error("Video generation timeout");
      }

      const response = await fetch(`/api/video/status?videoId=${videoId}`);
      if (!response.ok) {
        throw new Error("Failed to check video status");
      }

      const { status, videoUrl } = await response.json();

      if (status === "completed" && videoUrl) {
        onVideoGenerated(videoUrl);
        return;
      }

      if (status === "failed") {
        throw new Error("Video generation failed");
      }

      // Still processing, wait and retry
      attempts++;
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return poll();
    };

    return poll();
  };

  return (
    <div className="mt-2">
      <Button
        onClick={handleGenerateVideo}
        disabled={loading}
        variant="outline"
        size="sm"
      >
        {loading ? (
          <>
            <Loader2 className="h-3 w-3 mr-2 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Video className="h-3 w-3 mr-2" />
            Play as Video
          </>
        )}
      </Button>
      {error && (
        <p className="text-xs text-destructive mt-1">{error}</p>
      )}
    </div>
  );
}

