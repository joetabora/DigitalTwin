"use client";

import { useEffect, useState, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { createBrowserClient } from "@/lib/supabaseClient";
import { TwinPersonaCard } from "./TwinPersonaCard";
import { MessageThread } from "./MessageThread";
import { MessageInput } from "./MessageInput";
import { UnlockButton } from "./UnlockButton";
import { Card } from "@/components/ui/card";
import type { RealtimeChannel } from "@supabase/supabase-js";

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
  twin_a_approved?: boolean;
  twin_b_approved?: boolean;
}

interface ChatInterfaceProps {
  conversationId: string;
  userId: string;
}

export function ChatInterface({ conversationId, userId }: ChatInterfaceProps) {
  const { user } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const supabase = createBrowserClient();

  // Load conversation and messages
  useEffect(() => {
    loadConversation();
    loadMessages();
    setupRealtime();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [conversationId]);

  const loadConversation = async () => {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

    if (!error && data) {
      setConversation(data as Conversation);
    }
  };

  const loadMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setMessages(data as Message[]);
    }
    setLoading(false);
  };

  const setupRealtime = () => {
    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: `id=eq.${conversationId}`,
        },
        (payload) => {
          setConversation(payload.new as Conversation);
        }
      )
      .on(
        "broadcast",
        {
          event: "real_unlocked",
        },
        (payload) => {
          // Show notification when conversation is unlocked
          if (payload.payload.conversationId === conversationId) {
            alert("Your twin got you a match! The conversation is now unlocked.");
            // Reload conversation to get updated state
            loadConversation();
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
  };

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || sending || !conversation) return;

    setSending(true);

    try {
      // Determine which twin is sending (user's twin)
      const { data: userData } = await supabase
        .from("users")
        .select("id")
        .eq("clerk_id", userId)
        .single();

      if (!userData) {
        throw new Error("User not found");
      }

      const { data: twinData } = await supabase
        .from("twins")
        .select("id")
        .eq("user_id", userData.id)
        .single();

      if (!twinData) {
        throw new Error("Twin not found");
      }

      const senderTwinId = twinData.id;
      const isTwinA = conversation.twin_a_id === senderTwinId;
      const otherTwinId = isTwinA ? conversation.twin_b_id : conversation.twin_a_id;

      // Insert user message
      const { data: userMessage, error: msgError } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_type: "human",
          sender_id: senderTwinId,
          content: content.trim(),
        })
        .select()
        .single();

      if (msgError) {
        throw msgError;
      }

      setMessages((prev) => [...prev, userMessage as Message]);

      // Call API to get AI response
      const response = await fetch("/api/chat/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId,
          userMessage: content.trim(),
          senderTwinId,
          otherTwinId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get AI response");
      }

      const { message: aiMessage } = await response.json();
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleApprove = async (otherTwinId: string) => {
    if (!conversation) return;

    try {
      const response = await fetch("/api/chat/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId,
          otherTwinId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to approve");
      }

      const { conversation: updatedConv } = await response.json();
      setConversation(updatedConv);
    } catch (error) {
      console.error("Error approving:", error);
      alert("Failed to approve. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading conversation...</div>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Conversation not found</div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Left Sidebar - Twin Persona Card */}
      <div className="w-80 border-r border-border bg-background p-4 overflow-y-auto">
        <TwinPersonaCard
          conversationId={conversationId}
          userId={userId}
          conversation={conversation}
          onApprove={handleApprove}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4">
          <MessageThread
            messages={messages}
            conversation={conversation}
            userId={userId}
            onMessageUpdate={(messageId, videoUrl) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === messageId ? { ...m, video_url: videoUrl } : m
                )
              );
            }}
          />
        </div>

        {/* Unlock Button (if both approved) */}
        {conversation.twin_a_approved &&
          conversation.twin_b_approved &&
          conversation.state === "open" && (
            <div className="px-4 py-2 border-t border-border">
              <UnlockButton conversationId={conversationId} />
            </div>
          )}

        {/* Input Area */}
        <div className="border-t border-border p-4">
          <MessageInput onSend={handleSendMessage} disabled={sending} />
        </div>
      </div>
    </div>
  );
}

