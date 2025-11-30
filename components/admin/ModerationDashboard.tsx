"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react";

interface ModerationItem {
  id: string;
  message_id: string;
  conversation_id: string;
  content: string;
  category: string;
  confidence: number;
  status: string;
  created_at: string;
}

export function ModerationDashboard() {
  const [items, setItems] = useState<ModerationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createBrowserClient();

  useEffect(() => {
    loadModerationQueue();
  }, []);

  const loadModerationQueue = async () => {
    const { data, error } = await supabase
      .from("moderation_queue")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && data) {
      setItems(data as ModerationItem[]);
    }
    setLoading(false);
  };

  const handleReview = async (
    itemId: string,
    action: "approved" | "rejected"
  ) => {
    try {
      const response = await fetch("/api/admin/moderation/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          itemId,
          action,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to review item");
      }

      // Reload queue
      loadModerationQueue();
    } catch (error) {
      console.error("Error reviewing item:", error);
      alert("Failed to review item. Please try again.");
    }
  };

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      SELF_HARM: "destructive",
      ILLEGAL: "destructive",
      VIOLENT: "destructive",
      NSFW: "default",
      SAFE: "secondary",
    };

    return (
      <Badge variant={colors[category] as any || "default"}>
        {category}
      </Badge>
    );
  };

  if (loading) {
    return <div>Loading moderation queue...</div>;
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            No pending moderation items. All clear! ✅
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">
          Pending Reviews ({items.length})
        </h2>
        <Button onClick={loadModerationQueue} variant="outline">
          Refresh
        </Button>
      </div>

      {items.map((item) => (
        <Card key={item.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  {getCategoryBadge(item.category)}
                </CardTitle>
                <span className="text-sm text-muted-foreground">
                  {item.confidence.toFixed(2)} confidence
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleReview(item.id, "approved")}
                  className="text-green-600"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleReview(item.id, "rejected")}
                  className="text-red-600"
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Reject
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <p className="text-sm font-medium mb-1">Content:</p>
                <p className="text-sm bg-muted p-3 rounded">{item.content}</p>
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span>Message ID: {item.message_id.substring(0, 8)}...</span>
                <span>
                  {new Date(item.created_at).toLocaleString()}
                </span>
              </div>
              {(item.category === "SELF_HARM" ||
                item.category === "ILLEGAL") && (
                <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 dark:bg-orange-950 p-2 rounded">
                  <AlertTriangle className="h-4 w-4" />
                  <span>
                    This content was automatically blocked and a neutral response
                    was sent to the user.
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

