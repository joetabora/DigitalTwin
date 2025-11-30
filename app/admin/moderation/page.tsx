import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ModerationDashboard } from "@/components/admin/ModerationDashboard";

export default async function ModerationPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // TODO: Check if user is admin
  // For now, allow any authenticated user (add admin check later)
  // const isAdmin = await checkAdminStatus(userId);
  // if (!isAdmin) {
  //   redirect("/dashboard");
  // }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Moderation Dashboard</h1>
          <p className="text-muted-foreground">
            Review and manage flagged content
          </p>
        </div>
        <ModerationDashboard />
      </div>
    </div>
  );
}

