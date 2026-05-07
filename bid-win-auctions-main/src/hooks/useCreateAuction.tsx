import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface CreateAuctionData {
  title: string;
  description: string;
  imageFile?: File | null;
  categoryId: string;
  startingBid: number;
  endTime: Date;
  bidIncrement?: number;
  isUpcoming?: boolean;
}

export function useCreateAuction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const { user } = useAuth();

  const uploadAuctionImage = async (file: File, auctionId: string): Promise<string> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${auctionId}-${Date.now()}.${fileExt}`;
    const filePath = `${auctionId}/${fileName}`;

    console.log("📸 Uploading image:", {
      fileName,
      fileSize: file.size,
      fileType: file.type,
      filePath,
      bucket: "auction-images",
    });

    const { error: uploadError } = await supabase.storage
      .from("auction-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("❌ Upload Error:", uploadError);
      throw new Error(`Image upload failed: ${uploadError.message}`);
    }

    console.log("✅ Image uploaded successfully");

    // Get public URL
    const { data } = supabase.storage.from("auction-images").getPublicUrl(filePath);

    console.log("🔗 Public URL:", data.publicUrl);
    return data.publicUrl;
  };

  const createAuction = async (data: CreateAuctionData) => {
    if (!user) {
      throw new Error("You must be logged in to create an auction");
    }

    // Debug: Check if user ID is available
    console.log("🔐 Auth Check:", {
      userId: user.id,
      userEmail: user.email,
      authenticated: !!user.id,
    });

    try {
      setLoading(true);
      setError(null);

      // Validate inputs
      if (!data.title || data.title.trim().length === 0) {
        throw new Error("Auction title is required");
      }

      if (data.startingBid < 0) {
        throw new Error("Starting bid must be 0 or higher");
      }

      if (data.endTime <= new Date()) {
        throw new Error("End time must be in the future");
      }

      // Validate file if provided
      if (data.imageFile) {
        if (!data.imageFile.type.startsWith("image/")) {
          throw new Error("Please select a valid image file");
        }

        if (data.imageFile.size > 5 * 1024 * 1024) {
          throw new Error("Image file must be less than 5MB");
        }
      }

      const bidIncrement = data.bidIncrement || 10;
      
      // Default image URL if no image is provided
      const defaultImageUrl = "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600&h=400&fit=crop";
      let imageUrl = defaultImageUrl;

      // First create the auction
      const { data: newAuction, error: createError } = await supabase
        .from("auctions")
        .insert([
          {
            title: data.title,
            description: data.description,
            image_url: imageUrl,
            category_id: data.categoryId || null,
            starting_bid: data.startingBid,
            current_bid: data.startingBid,
            bid_increment: bidIncrement,
            end_time: data.endTime.toISOString(),
            seller_id: user.id,
            is_live: !data.isUpcoming, // Set to false if upcoming, true otherwise
            is_ended: false,
          },
        ])
        .select();

      if (createError) throw createError;

      const auctionId = newAuction?.[0].id;
      if (!auctionId) throw new Error("Failed to create auction");

      // Upload image if provided
      if (data.imageFile) {
        try {
          console.log("🖼️ Starting image upload...");
          imageUrl = await uploadAuctionImage(data.imageFile, auctionId);
          console.log("✅ Image uploaded, updating auction...");

          // Update auction with image URL
          const { data: updatedAuction, error: updateError } = await supabase
            .from("auctions")
            .update({ image_url: imageUrl })
            .eq("id", auctionId)
            .select();

          if (updateError) throw updateError;

          console.log("✅ Auction updated with image URL");
          return updatedAuction?.[0];
        } catch (imageError: any) {
          console.error("⚠️ Image upload failed, but auction created:", imageError);
          // Even if image upload fails, return the auction (it has default image)
          return newAuction?.[0];
        }
      }

      return newAuction?.[0];
    } catch (err) {
      const error = err as Error;
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return { createAuction, loading, error };
}
