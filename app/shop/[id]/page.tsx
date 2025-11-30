import { createServerClient } from "@/lib/supabaseClient";
import { redirect } from "next/navigation";
import { TwinPurchase } from "@/components/shop/TwinPurchase";

async function getPremadeTwin(id: string) {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("premade_twins")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

export default async function TwinPurchasePage({
  params,
}: {
  params: { id: string };
}) {
  const twin = await getPremadeTwin(params.id);

  if (!twin) {
    redirect("/shop");
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <TwinPurchase twin={twin} />
      </div>
    </div>
  );
}

