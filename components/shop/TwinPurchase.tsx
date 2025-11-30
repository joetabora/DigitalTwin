"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tag, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface PremadeTwin {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
  style_tags: string[] | null;
  preview_image_url: string | null;
}

interface TwinPurchaseProps {
  twin: PremadeTwin;
}

export function TwinPurchase({ twin }: TwinPurchaseProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const handlePurchase = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/shop/purchase", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          premadeTwinId: twin.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Purchase failed");
      }

      const { checkoutUrl } = await response.json();

      // Redirect to Stripe Checkout
      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      } else {
        // If no checkout URL, purchase was successful (test mode)
        router.push("/dashboard?purchased=true");
      }
    } catch (err: any) {
      console.error("Purchase error:", err);
      setError(err.message || "Failed to process purchase");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">{twin.name}</h1>
        {twin.description && (
          <p className="text-muted-foreground">{twin.description}</p>
        )}
      </div>

      {twin.preview_image_url && (
        <div className="aspect-video bg-muted rounded-lg overflow-hidden">
          <img
            src={twin.preview_image_url}
            alt={twin.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Purchase Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {twin.style_tags && twin.style_tags.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Style Tags:</p>
              <div className="flex flex-wrap gap-2">
                {twin.style_tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    <Tag className="h-3 w-3 mr-1" />
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t">
            <div>
              <p className="text-sm text-muted-foreground">Price</p>
              <p className="text-3xl font-bold">{formatPrice(twin.price_cents)}</p>
            </div>
            <Button
              onClick={handlePurchase}
              disabled={loading}
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                `Purchase for ${formatPrice(twin.price_cents)}`
              )}
            </Button>
          </div>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">
              {error}
            </div>
          )}

          <div className="text-xs text-muted-foreground pt-4 border-t">
            <p>
              This purchase will create a "test twin" in your account. Test
              twins are non-transferable and cannot be used for production
              conversations.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

