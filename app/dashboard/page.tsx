import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ConversationsList } from "@/components/chat/ConversationsList";

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Twin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your digital twin and training sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-lg border border-border bg-card">
            <h2 className="text-2xl font-semibold mb-4">Training</h2>
            <p className="text-muted-foreground mb-4">
              Start training your digital twin to learn your patterns and
              preferences.
            </p>
            <Link href="/dashboard/training">
              <Button>Start Twin Training</Button>
            </Link>
          </div>

          <div className="p-6 rounded-lg border border-border bg-card">
            <h2 className="text-2xl font-semibold mb-4">Settings</h2>
            <p className="text-muted-foreground mb-4">
              Configure your digital twin settings and preferences.
            </p>
            <Button variant="outline">Coming Soon</Button>
          </div>
        </div>

        <div className="mt-8">
          <h2 className="text-2xl font-semibold mb-4">Active Conversations</h2>
          <ConversationsList />
        </div>
      </div>
    </div>
  );
}

