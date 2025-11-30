import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { TrainingWizard } from "@/components/training/TrainingWizard";

export default async function TrainingPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <TrainingWizard />
    </div>
  );
}

