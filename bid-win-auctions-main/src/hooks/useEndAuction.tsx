import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { emitNotification } from "@/hooks/useNotificationEmitter";

export function useEndAuction() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endAuction = async (auctionId: string): Promise<boolean> => {
    if (!user) {
      setError("User not authenticated");
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      // First, verify that the current user is the auction seller
      const { data: auction, error: fetchError } = await supabase
        .from("auctions")
        .select("seller_id, is_ended, id, title, current_bid")
        .eq("id", auctionId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!auction) {
        setError("Auction not found");
        return false;
      }

      if (auction.seller_id !== user.id) {
        setError("Only the auction seller can end this auction");
        return false;
      }

      if (auction.is_ended) {
        setError("This auction has already ended");
        return false;
      }

      // Get the highest bid to set as winner if any bids exist
      const { data: bids, error: bidsError } = await supabase
        .from("bids")
        .select("bidder_id, amount")
        .eq("auction_id", auctionId)
        .order("amount", { ascending: false })
        .limit(1);

      if (bidsError) throw bidsError;

      const winnerId = bids && bids.length > 0 ? bids[0].bidder_id : null;

      // Update the auction to mark as ended
      const { error: updateError } = await supabase
        .from("auctions")
        .update({
          is_ended: true,
          is_live: false,
          end_time: new Date().toISOString(),
          winner_id: winnerId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", auctionId);

      if (updateError) throw updateError;

      console.log("✅ Auction ended successfully", {
        auctionId,
        winnerId,
        hasBids: bids && bids.length > 0,
      });

      // Emit notification if there's a winner
      if (winnerId) {
        await emitNotification({
          type: "auction_won",
          title: "Congratulations! 🎉",
          message: `You won the auction for ${auction.title}! Final bid: $${Number(auction.current_bid).toLocaleString()}`,
          auctionId: auctionId,
          auctionTitle: auction.title,
          userId: winnerId,
        });
      }

      // Emit notification about auction ending
      await emitNotification({
        type: "auction_ended",
        title: "Auction Ended",
        message: `${auction.title} has ended. ${winnerId ? "A winner has been declared." : "No bids were placed."}`,
        auctionId: auctionId,
        auctionTitle: auction.title,
      });

      return true;
    } catch (err: any) {
      const message = err.message || "Failed to end auction";
      setError(message);
      console.error("❌ Error ending auction:", err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { endAuction, loading, error };
}
