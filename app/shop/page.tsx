import { createServerClient } from "@/lib/supabaseClient";
import { ShopGrid } from "@/components/shop/ShopGrid";

async function getPremadeTwins() {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("premade_twins")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching premade twins:", error);
    return [];
  }

  return data || [];
}

export default async function ShopPage() {
  const premadeTwins = await getPremadeTwins();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Twin Shop</h1>
          <p className="text-muted-foreground">
            Browse and purchase premade twin templates
          </p>
        </div>
        <ShopGrid twins={premadeTwins} />
      </div>
    </div>
  );
}

