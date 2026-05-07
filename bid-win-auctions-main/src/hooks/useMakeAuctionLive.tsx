import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { emitNotification } from "@/hooks/useNotificationEmitter";

export function useMakeAuctionLive() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const makeAuctionLive = async (
    auctionId: string,
    durationHours: number
  ): Promise<boolean> => {
    if (!user) {
      setError("User not authenticated");
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      // Verify that the current user is the auction seller
      const { data: auction, error: fetchError } = await supabase
        .from("auctions")
        .select("seller_id, is_live, is_ended, id, title")
        .eq("id", auctionId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!auction) {
        setError("Auction not found");
        return false;
      }

      if (auction.seller_id !== user.id) {
        setError("Only the auction seller can activate this auction");
        return false;
      }

      if (auction.is_live) {
        setError("This auction is already live");
        return false;
      }

      if (auction.is_ended) {
        setError("Cannot activate an ended auction");
        return false;
      }

      // Calculate new end time
      const now = new Date();
      const endTime = new Date(now.getTime() + durationHours * 60 * 60 * 1000);

      // Update auction to make it live
      const { error: updateError } = await supabase
        .from("auctions")
        .update({
          is_live: true,
          end_time: endTime.toISOString(),
        })
        .eq("id", auctionId);

      if (updateError) throw updateError;

      // Emit notification that auction is now live
      await emitNotification({
        type: "auction_live",
        title: "New Auction Live! 🚀",
        message: `${auction.title} is now live! Start bidding now.`,
        auctionId: auctionId,
        auctionTitle: auction.title,
      });

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "An error occurred";
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { makeAuctionLive, loading, error };
}
