import { createServerClient } from "@/lib/supabaseClient";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

async function verifyPurchase(sessionId: string, userId: string) {
  const supabase = await createServerClient();

  // Get user's Supabase ID
  const { data: userData } = await supabase
    .from("users")
    .select("id")
    .eq("clerk_id", userId)
    .single();

  if (!userData) {
    return null;
  }

  // Check if purchase exists
  const { data: purchase } = await supabase
    .from("twin_purchases")
    .select("*, premade_twins(name), twins(id)")
    .eq("user_id", userData.id)
    .order("purchased_at", { ascending: false })
    .limit(1)
    .single();

  return purchase;
}

export default async function ShopSuccessPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const purchase = searchParams.session_id
    ? await verifyPurchase(searchParams.session_id, userId)
    : null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-3xl font-bold mb-2">Purchase Successful!</h1>
            <p className="text-muted-foreground mb-6">
              {purchase
                ? `Your test twin "${(purchase as any).premade_twins?.name}" has been created.`
                : "Your purchase is being processed."}
            </p>
            <div className="flex gap-4 justify-center">
              <Link href="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
              <Link href="/shop">
                <Button variant="outline">Browse More</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

