"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThumbsUp, Ghost } from "lucide-react";

interface Twin {
  id: string;
  profile_json: {
    summary?: string;
  };
}

interface Conversation {
  id: string;
  twin_a_id: string;
  twin_b_id: string;
  twin_a_approved?: boolean;
  twin_b_approved?: boolean;
}

interface TwinPersonaCardProps {
  conversationId: string;
  userId: string;
  conversation: Conversation;
  onApprove: (twinId: string) => void;
}

export function TwinPersonaCard({
  conversationId,
  userId,
  conversation,
  onApprove,
}: TwinPersonaCardProps) {
  const [twinA, setTwinA] = useState<Twin | null>(null);
  const [twinB, setTwinB] = useState<Twin | null>(null);
  const [userTwinId, setUserTwinId] = useState<string | null>(null);
  const supabase = createBrowserClient();

  useEffect(() => {
    loadTwins();
  }, [conversation]);

  const loadTwins = async () => {
    // Get user's twin ID
    const { data: userData } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (userData) {
      const { data: twinData } = await supabase
        .from("twins")
        .select("id")
        .eq("user_id", userData.id)
        .single();

      if (twinData) {
        setUserTwinId(twinData.id);
      }
    }

    // Load both twins
    const { data: twinAData } = await supabase
      .from("twins")
      .select("id, profile_json")
      .eq("id", conversation.twin_a_id)
      .single();

    const { data: twinBData } = await supabase
      .from("twins")
      .select("id, profile_json")
      .eq("id", conversation.twin_b_id)
      .single();

    if (twinAData) setTwinA(twinAData as Twin);
    if (twinBData) setTwinB(twinBData as Twin);
  };

  const otherTwin = userTwinId === conversation.twin_a_id ? twinB : twinA;
  const otherTwinId = userTwinId === conversation.twin_a_id
    ? conversation.twin_b_id
    : conversation.twin_a_id;
  const isApproved = userTwinId === conversation.twin_a_id
    ? conversation.twin_a_approved
    : conversation.twin_b_approved;

  const handleGhostMode = async (otherTwinId: string) => {
    if (
      !confirm(
        "Ghost Mode will politely end this conversation without notifying the other person. This is a one-time purchase of $9.99. Continue?"
      )
    ) {
      return;
    }

    try {
      // TODO: Integrate with Stripe or your payment processor
      // For now, we'll use a mock payment intent
      const paymentIntentId = `pi_mock_${Date.now()}`;

      const response = await fetch("/api/chat/ghost", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId,
          paymentIntentId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to activate Ghost Mode");
      }

      alert("Ghost Mode activated. The conversation has been ended.");
      // Redirect to dashboard
      window.location.href = "/dashboard";
    } catch (error) {
      console.error("Error activating Ghost Mode:", error);
      alert("Failed to activate Ghost Mode. Please try again.");
    }
  };

  if (!otherTwin) {
    return <Card>Loading twin profile...</Card>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Twin Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">Profile Summary</p>
          <p className="text-sm">
            {otherTwin.profile_json?.summary ||
              "No profile summary available"}
          </p>
        </div>

        <div className="border-t border-border pt-4 space-y-2">
          <p className="text-sm font-medium mb-2">Actions</p>
          <Button
            variant={isApproved ? "default" : "outline"}
            onClick={() => otherTwinId && onApprove(otherTwinId)}
            disabled={isApproved}
            className="w-full"
          >
            <ThumbsUp className="h-4 w-4 mr-2" />
            {isApproved ? "Approved" : "Give Thumbs Up"}
          </Button>
          <Button
            variant="outline"
            onClick={() => otherTwinId && handleGhostMode(otherTwinId)}
            className="w-full text-destructive hover:text-destructive"
          >
            <Ghost className="h-4 w-4 mr-2" />
            Ghost Mode ($9.99)
          </Button>
        </div>

        {conversation.twin_a_approved && conversation.twin_b_approved && (
          <div className="border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">
              Both twins have approved! You can unlock to chat with the real
              person.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

