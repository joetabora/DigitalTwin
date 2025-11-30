"use client";

import { useCallback, useState, useRef } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createBrowserClient } from "@/lib/supabaseClient";
import type { PhotoUpload } from "@/lib/schemas/training";

interface PhotosStepProps {
  photos: PhotoUpload[];
  onPhotosChange: (photos: PhotoUpload[]) => void;
  errors?: { photos?: { message?: string } };
}

export function PhotosStep({
  photos,
  onPhotosChange,
  errors,
}: PhotosStepProps) {
  const [uploading, setUploading] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createBrowserClient();

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      const newPhotos: PhotoUpload[] = [];

      for (const file of fileArray) {
        if (photos.length + newPhotos.length >= 20) break;
        if (!file.type.startsWith("image/")) continue;

        // Create preview
        const preview = URL.createObjectURL(file);

        // Upload to Supabase Storage
        setUploading(file.name);
        const fileExt = file.name.split(".").pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `twins/photos/${fileName}`;

        const { data, error } = await supabase.storage
          .from("twins")
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (error) {
          console.error("Upload error:", error);
          setUploading(null);
          continue;
        }

        newPhotos.push({
          file,
          preview,
          storagePath: filePath,
        });

        setUploading(null);
      }

      onPhotosChange([...photos, ...newPhotos]);
    },
    [photos, onPhotosChange, supabase]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragActive(false);
      if (e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        handleFiles(e.target.files);
      }
    },
    [handleFiles]
  );

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    onPhotosChange(newPhotos);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Upload Photos</h2>
        <p className="text-muted-foreground">
          Add 8-20 photos of yourself. Drag and drop or click to upload.
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          {photos.length}/20 photos uploaded
        </p>
      </div>

      {errors?.photos && (
        <p className="text-sm text-destructive">{errors.photos.message}</p>
      )}

      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50"
        } ${photos.length >= 20 ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileInput}
          className="hidden"
          disabled={photos.length >= 20}
        />
        <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        {isDragActive ? (
          <p className="text-lg font-medium">Drop the files here...</p>
        ) : (
          <>
            <p className="text-lg font-medium mb-2">
              Drag & drop photos here, or click to select
            </p>
            <p className="text-sm text-muted-foreground">
              PNG, JPG, GIF, WEBP up to 10MB
            </p>
          </>
        )}
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-4 gap-4">
          {photos.map((photo, index) => (
            <Card key={index} className="relative group">
              <CardContent className="p-0">
                <div className="relative aspect-square">
                  <img
                    src={photo.preview}
                    alt={`Photo ${index + 1}`}
                    className="w-full h-full object-cover rounded-lg"
                  />
                  {uploading === photo.file.name && (
                    <div className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-lg">
                      <p className="text-sm">Uploading...</p>
                    </div>
                  )}
                  <button
                    onClick={() => removePhoto(index)}
                    className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

