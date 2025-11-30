"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Unlock } from "lucide-react";

interface UnlockButtonProps {
  conversationId: string;
}

export function UnlockButton({ conversationId }: UnlockButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleUnlock = async () => {
    if (!confirm("Are you sure you want to unlock? This will reveal that you're chatting with a digital twin and allow you to chat with the real person.")) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/chat/unlock", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ conversationId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to unlock conversation");
      }

      alert("Conversation unlocked! You can now chat with the real person.");
      // Page will update via realtime subscription
    } catch (error: any) {
      console.error("Error unlocking:", error);
      alert(error.message || "Failed to unlock conversation. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleUnlock}
      disabled={loading}
      className="w-full"
      variant="default"
    >
      <Unlock className="h-4 w-4 mr-2" />
      {loading ? "Unlocking..." : "Unlock Real Human"}
    </Button>
  );
}

