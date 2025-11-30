"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Tag } from "lucide-react";
import Link from "next/link";

interface PremadeTwin {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
  style_tags: string[] | null;
  preview_image_url: string | null;
}

interface ShopGridProps {
  twins: PremadeTwin[];
}

export function ShopGrid({ twins }: ShopGridProps) {
  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  if (twins.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            No premade twins available yet. Check back soon!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {twins.map((twin) => (
        <Card key={twin.id} className="flex flex-col">
          {twin.preview_image_url && (
            <div className="aspect-video bg-muted rounded-t-lg overflow-hidden">
              <img
                src={twin.preview_image_url}
                alt={twin.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <CardHeader>
            <CardTitle>{twin.name}</CardTitle>
            {twin.description && (
              <p className="text-sm text-muted-foreground mt-2">
                {twin.description}
              </p>
            )}
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between">
            <div>
              {twin.style_tags && twin.style_tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {twin.style_tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
              <div className="text-2xl font-bold mb-4">
                {formatPrice(twin.price_cents)}
              </div>
            </div>
            <Link href={`/shop/${twin.id}`}>
              <Button className="w-full">
                <ShoppingCart className="h-4 w-4 mr-2" />
                Purchase
              </Button>
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

