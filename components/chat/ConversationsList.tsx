"use client";

import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { createBrowserClient } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Conversation {
  id: string;
  twin_a_id: string;
  twin_b_id: string;
  state: "open" | "unlocked" | "rejected";
  created_at: string;
}

export function ConversationsList() {
  const { user } = useUser();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createBrowserClient();

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  const loadConversations = async () => {
    if (!user) return;

    // Get user's twin ID
    const { data: userData } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", user.id)
      .single();

    if (!userData) {
      setLoading(false);
      return;
    }

    const { data: twinData } = await supabase
      .from("twins")
      .select("id")
      .eq("user_id", userData.id)
      .single();

    if (!twinData) {
      setLoading(false);
      return;
    }

    // Get conversations where user's twin is involved
    // Exclude rejected conversations (Ghost Mode)
    const { data: convs, error } = await supabase
      .from("conversations")
      .select("*")
      .or(`twin_a_id.eq.${twinData.id},twin_b_id.eq.${twinData.id}`)
      .neq("state", "rejected") // Hide rejected conversations
      .order("created_at", { ascending: false });

    if (!error && convs) {
      setConversations(convs as Conversation[]);
    }
    setLoading(false);
  };

  if (loading) {
    return <div>Loading conversations...</div>;
  }

  if (conversations.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground">No active conversations yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {conversations.map((conv) => (
        <Card key={conv.id}>
          <CardHeader>
            <CardTitle>Conversation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  State: {conv.state}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(conv.created_at).toLocaleDateString()}
                </p>
              </div>
              <Link href={`/dashboard/match/${conv.id}`}>
                <Button>Open Chat</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

