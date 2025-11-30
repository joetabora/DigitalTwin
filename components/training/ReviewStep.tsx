"use client";

import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface ReviewStepProps {
  summary: string;
  onSummaryChange: (summary: string) => void;
  answers: Record<string, { q_key: string; answer: string | string[]; isSpicy: boolean }>;
  errors?: { summary?: { message?: string } };
}

export function ReviewStep({
  summary,
  onSummaryChange,
  answers,
  errors,
}: ReviewStepProps) {
  const [generating, setGenerating] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    if (initialLoad && !summary) {
      generateSummary();
      setInitialLoad(false);
    }
  }, []);

  const generateSummary = async () => {
    setGenerating(true);
    try {
      const response = await fetch("/api/training/generate-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ answers }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate summary");
      }

      const data = await response.json();
      onSummaryChange(data.summary);
    } catch (error) {
      console.error("Error generating summary:", error);
      // Fallback summary
      onSummaryChange(
        "A unique individual with diverse interests and a warm personality. Looking for meaningful connections and authentic experiences."
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Review Your Twin Profile</h2>
        <p className="text-muted-foreground">
          Review and edit the auto-generated summary of your digital twin.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Profile Summary</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={generateSummary}
              disabled={generating}
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                "Regenerate"
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {generating && !summary ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="ml-2 text-muted-foreground">
                Generating your profile summary...
              </p>
            </div>
          ) : (
            <>
              <Textarea
                value={summary}
                onChange={(e) => onSummaryChange(e.target.value)}
                placeholder="Your twin profile summary..."
                rows={8}
                className="font-medium"
              />
              <p className="text-sm text-muted-foreground mt-2">
                {summary.length}/400 characters
              </p>
              {errors?.summary && (
                <p className="text-sm text-destructive mt-2">
                  {errors.summary.message}
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

