"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Edit2 } from "lucide-react";

interface PremadeTwin {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
  style_tags: string[] | null;
  preview_image_url: string | null;
  is_active: boolean;
}

export function AdminShopInterface() {
  const [twins, setTwins] = useState<PremadeTwin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PremadeTwin | null>(null);
  const supabase = createBrowserClient();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price_cents: "",
    style_tags: "",
    preview_image_url: "",
    profile_json: "",
  });

  useEffect(() => {
    loadTwins();
  }, []);

  const loadTwins = async () => {
    const { data, error } = await supabase
      .from("premade_twins")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setTwins(data as PremadeTwin[]);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        name: formData.name,
        description: formData.description || null,
        price_cents: parseInt(formData.price_cents) * 100, // Convert to cents
        style_tags: formData.style_tags
          ? formData.style_tags.split(",").map((t) => t.trim())
          : [],
        preview_image_url: formData.preview_image_url || null,
        profile_json: JSON.parse(formData.profile_json),
        is_active: true,
      };

      if (editing) {
        // Update
        await supabase
          .from("premade_twins")
          .update(payload)
          .eq("id", editing.id);
      } else {
        // Create
        await supabase.from("premade_twins").insert(payload);
      }

      // Reset form
      setFormData({
        name: "",
        description: "",
        price_cents: "",
        style_tags: "",
        preview_image_url: "",
        profile_json: "",
      });
      setShowForm(false);
      setEditing(null);
      loadTwins();
    } catch (error) {
      console.error("Error saving twin:", error);
      alert("Error saving twin. Check console for details.");
    }
  };

  const handleEdit = (twin: PremadeTwin) => {
    setEditing(twin);
    setFormData({
      name: twin.name,
      description: twin.description || "",
      price_cents: (twin.price_cents / 100).toString(),
      style_tags: twin.style_tags?.join(", ") || "",
      preview_image_url: twin.preview_image_url || "",
      profile_json: JSON.stringify({}, null, 2), // Would need to fetch full profile_json
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this premade twin?")) {
      return;
    }

    await supabase.from("premade_twins").delete().eq("id", id);
    loadTwins();
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Premade Twins</h2>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4 mr-2" />
          {showForm ? "Cancel" : "Add New"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editing ? "Edit" : "Create"} Premade Twin</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Price (USD)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="10"
                  max="50"
                  value={formData.price_cents}
                  onChange={(e) =>
                    setFormData({ ...formData, price_cents: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label>Style Tags (comma-separated)</Label>
                <Input
                  value={formData.style_tags}
                  onChange={(e) =>
                    setFormData({ ...formData, style_tags: e.target.value })
                  }
                  placeholder="flirty, intellectual, funny"
                />
              </div>
              <div>
                <Label>Preview Image URL</Label>
                <Input
                  value={formData.preview_image_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      preview_image_url: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label>Profile JSON</Label>
                <Textarea
                  value={formData.profile_json}
                  onChange={(e) =>
                    setFormData({ ...formData, profile_json: e.target.value })
                  }
                  rows={10}
                  placeholder='{"name": "Example Twin", "summary": "..."}'
                  required
                />
              </div>
              <Button type="submit">{editing ? "Update" : "Create"}</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {twins.map((twin) => (
          <Card key={twin.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle>{twin.name}</CardTitle>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(twin)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(twin.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-2">
                ${(twin.price_cents / 100).toFixed(2)}
              </p>
              {twin.description && (
                <p className="text-sm mb-2">{twin.description}</p>
              )}
              <div className="flex gap-2">
                {twin.style_tags?.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs bg-muted px-2 py-1 rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Status: {twin.is_active ? "Active" : "Inactive"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

