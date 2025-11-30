"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";

interface PricingCardProps {
  name: string;
  price: number;
  period: "month" | "one-time";
  description: string;
  features: string[];
  priceId: string;
  userId: string | null;
  highlight?: boolean;
  oneTime?: boolean;
}

export function PricingCard({
  name,
  price,
  period,
  description,
  features,
  priceId,
  userId,
  highlight = false,
  oneTime = false,
}: PricingCardProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubscribe = async () => {
    if (!userId) {
      router.push("/sign-in");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          priceId,
          mode: oneTime ? "payment" : "subscription",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create checkout session");
      }

      const { sessionId, sessionUrl } = await response.json();
      
      // Redirect to Stripe Checkout
      const checkoutUrl = sessionUrl || sessionId;
      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      }
    } catch (error) {
      console.error("Error creating checkout session:", error);
      alert("Failed to start checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      className={`relative ${
        highlight
          ? "border-primary shadow-lg scale-105"
          : "border-border"
      }`}
    >
      {highlight && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
          <span className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium">
            Most Popular
          </span>
        </div>
      )}
      <CardHeader>
        <CardTitle className="text-2xl">{name}</CardTitle>
        <div className="mt-4">
          <span className="text-4xl font-bold">${price}</span>
          {!oneTime && <span className="text-muted-foreground">/{period}</span>}
          {oneTime && <span className="text-muted-foreground"> one-time</span>}
        </div>
        <p className="text-sm text-muted-foreground mt-2">{description}</p>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3 mb-6">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start">
              <Check className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
              <span className="text-sm">{feature}</span>
            </li>
          ))}
        </ul>
        <Button
          onClick={handleSubscribe}
          disabled={loading || !priceId}
          className="w-full"
          variant={highlight ? "default" : "outline"}
        >
          {loading ? "Loading..." : oneTime ? "Purchase" : "Subscribe"}
        </Button>
      </CardContent>
    </Card>
  );
}

