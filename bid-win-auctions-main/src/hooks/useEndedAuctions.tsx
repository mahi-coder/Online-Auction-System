
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuctionWithCategory } from "@/hooks/useAuctions";

export function useEndedAuctions() {
  const [auctions, setAuctions] = useState<AuctionWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEndedAuctions();
  }, []);

  function transformAuction(auction: any): AuctionWithCategory {
    return {
      id: auction.id,
      title: auction.title,
      description: auction.description,
      imageUrl: auction.image_url || "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600",
      images: auction.images || [],
      currentBid: Number(auction.current_bid),
      startingBid: Number(auction.starting_bid),
      bidIncrement: Number(auction.bid_increment),
      bidCount: auction.bid_count,
      endTime: new Date(auction.end_time),
      isLive: auction.is_live,
      isEnded: auction.is_ended,
      category: auction.categories?.name || "Uncategorized",
      categoryId: auction.category_id,
      watchCount: auction.watch_count,
      sellerId: auction.seller_id,
      winnerId: auction.winner_id,
    };
  }

  async function fetchEndedAuctions() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("auctions")
        .select(`*, categories ( id, name, slug )`)
        .eq("is_ended", true)
        .order("end_time", { ascending: false });
      if (error) throw error;
      setAuctions((data || []).map(transformAuction));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return { auctions, loading, error, refetch: fetchEndedAuctions };
}
