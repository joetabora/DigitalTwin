import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { PricingCard } from "@/components/pricing/PricingCard";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export default async function PricingPage() {
  const { userId } = await auth();

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Choose Your Plan</h1>
          <p className="text-lg text-muted-foreground">
            Unlock the full potential of your digital twin
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Basic Plan */}
          <PricingCard
            name="Basic"
            price={29}
            period="month"
            description="Perfect for getting started"
            features={[
              "Digital twin creation",
              "Basic chat features",
              "Photo uploads (8-20)",
              "Voice recording (5 clips)",
              "50 personality questions",
              "AI-generated summaries",
            ]}
            priceId={process.env.NEXT_PUBLIC_STRIPE_BASIC_PRICE_ID || ""}
            userId={userId}
            highlight={false}
          />

          {/* Twin+ Plan */}
          <PricingCard
            name="Twin+"
            price={79}
            period="month"
            description="Advanced features for power users"
            features={[
              "Everything in Basic",
              "Voice clone technology",
              "HeyGen video avatar",
              "Advanced AI responses",
              "Priority support",
              "Unlimited conversations",
            ]}
            priceId={process.env.NEXT_PUBLIC_STRIPE_TWIN_PLUS_PRICE_ID || ""}
            userId={userId}
            highlight={true}
          />

          {/* Ghost Mode One-Time */}
          <PricingCard
            name="Ghost Mode"
            price={9}
            period="one-time"
            description="Politely end a conversation"
            features={[
              "One-time purchase",
              "Politely reject a match",
              "No notification sent",
              "Conversation hidden",
              "Available in chat",
            ]}
            priceId={process.env.NEXT_PUBLIC_STRIPE_GHOST_MODE_PRICE_ID || ""}
            userId={userId}
            highlight={false}
            oneTime={true}
          />
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            All plans include a 14-day money-back guarantee
          </p>
        </div>
      </div>
    </div>
  );
}

