"use client";

import { useEffect, useRef, useState } from "react";
import { createBrowserClient } from "@/lib/supabaseClient";
import { Card } from "@/components/ui/card";
import { VideoButton } from "./VideoButton";

interface Message {
  id: string;
  conversation_id: string;
  sender_type: "twin" | "human" | "system";
  sender_id: string;
  content: string;
  video_url?: string | null;
  created_at: string;
}

interface Conversation {
  id: string;
  twin_a_id: string;
  twin_b_id: string;
  state: "open" | "unlocked" | "rejected";
}

interface MessageThreadProps {
  messages: Message[];
  conversation: Conversation;
  userId: string;
  onMessageUpdate?: (messageId: string, videoUrl: string) => void;
}

export function MessageThread({
  messages,
  conversation,
  userId,
  onMessageUpdate,
}: MessageThreadProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [userTwinId, setUserTwinId] = useState<string | null>(null);
  const [hasVideoAccess, setHasVideoAccess] = useState(false);
  const supabase = createBrowserClient();

  useEffect(() => {
    loadUserTwinId();
    checkVideoAccess();
  }, []);

  const checkVideoAccess = async () => {
    try {
      const response = await fetch("/api/subscription/status");
      if (response.ok) {
        const subscription = await response.json();
        setHasVideoAccess(subscription?.tier === "twin_plus");
      }
    } catch (error) {
      console.error("Error checking video access:", error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadUserTwinId = async () => {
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
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const isUnlocked = conversation.state === "unlocked";

  return (
    <div className="space-y-4">
      {messages.map((message) => {
        const isFromUser = message.sender_id === userTwinId;
        const isTwin = message.sender_type === "twin";
        const label = isUnlocked
          ? isFromUser
            ? "You"
            : isTwin
            ? "Twin"
            : "Human"
          : isFromUser
          ? "You (Twin)"
          : "Twin";

        return (
          <div
            key={message.id}
            className={`flex ${isFromUser ? "justify-end" : "justify-start"}`}
          >
            <Card
              className={`max-w-[70%] ${
                isFromUser
                  ? "bg-primary text-primary-foreground"
                  : "bg-card"
              }`}
            >
              <div className="p-3">
                <div className="text-xs opacity-70 mb-1">{label}</div>
                {message.video_url ? (
                  <div className="space-y-2">
                    <video
                      src={message.video_url}
                      controls
                      className="w-full rounded-lg"
                      style={{ maxHeight: "400px" }}
                    />
                    <div className="text-sm opacity-80">{message.content}</div>
                  </div>
                ) : (
                  <>
                    <div className="text-sm whitespace-pre-wrap">
                      {message.content}
                    </div>
                    {isTwin &&
                      hasVideoAccess &&
                      !message.video_url &&
                      message.content.length > 0 &&
                      message.content.length <= 300 && (
                        <VideoButton
                          messageId={message.id}
                          text={message.content}
                          twinId={message.sender_id}
                          onVideoGenerated={(videoUrl) => {
                            if (onMessageUpdate) {
                              onMessageUpdate(message.id, videoUrl);
                            }
                          }}
                        />
                      )}
                  </>
                )}
                <div className="text-xs opacity-70 mt-1">
                  {new Date(message.created_at).toLocaleTimeString()}
                </div>
              </div>
            </Card>
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
}

