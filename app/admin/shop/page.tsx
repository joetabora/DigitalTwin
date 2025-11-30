import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AdminShopInterface } from "@/components/admin/AdminShopInterface";

export default async function AdminShopPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // TODO: Check if user is admin
  // For now, allow any authenticated user (add admin check later)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Admin Shop</h1>
          <p className="text-muted-foreground">
            Upload and manage premade twin templates
          </p>
        </div>
        <AdminShopInterface />
      </div>
    </div>
  );
}

