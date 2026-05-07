import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export type Auction = Tables<"auctions"> & {
  category?: Tables<"categories"> | null;
};

export interface AuctionWithCategory {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  images: string[];
  currentBid: number;
  startingBid: number;
  bidIncrement: number;
  bidCount: number;
  endTime: Date;
  isLive: boolean;
  isEnded: boolean;
  category: string;
  categoryId: string | null;
  watchCount: number;
  sellerId: string;
  winnerId: string | null;
}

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

export function useAuctions(options?: { sellerId?: string }) {
  const [auctions, setAuctions] = useState<AuctionWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchAuctions();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('auctions-realtime', { config: { broadcast: { self: true } } })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'auctions',
        },
        (payload) => {
          console.log("Auction list update received:", payload);
          fetchAuctions();
        }
      )
      .subscribe((status) => {
        console.log("Auctions subscription status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.sellerId]);

  async function fetchAuctions() {
    try {
      setLoading(true);
      let query = supabase
        .from("auctions")
        .select(`
          *,
          categories (
            id,
            name,
            slug
          )
        `)
        .order("created_at", { ascending: false });

      if (options?.sellerId) {
        query = query.eq("seller_id", options.sellerId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setAuctions((data || []).map(transformAuction));
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { auctions, loading, error, refetch: fetchAuctions };
}

export function useLiveAuctions() {
  const [auctions, setAuctions] = useState<AuctionWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchLiveAuctions();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('live-auctions-realtime', { config: { broadcast: { self: true } } })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'auctions',
        },
        (payload) => {
          console.log("Live auction update received:", payload);
          // If it's an UPDATE event, immediately refetch to get latest bid count
          if (payload.eventType === 'UPDATE') {
            console.log("Auction was updated, refetching live auctions...");
            fetchLiveAuctions();
          }
        }
      )
      .subscribe((status) => {
        console.log("Live auctions subscription status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchLiveAuctions() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("auctions")
        .select(`
          *,
          categories (
            id,
            name,
            slug
          )
        `)
        .eq("is_live", true)
        .eq("is_ended", false)
        .gt("end_time", new Date().toISOString())
        .order("end_time", { ascending: true });

      if (error) throw error;
      
      setAuctions((data || []).map(transformAuction));
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { auctions, loading, error, refetch: fetchLiveAuctions };
}

export function useAuction(id: string | undefined) {
  const [auction, setAuction] = useState<AuctionWithCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    fetchAuction();

    // Subscribe to realtime updates for this auction
    const channel = supabase
      .channel(`auction-${id}`, { config: { broadcast: { self: true } } })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'auctions',
          filter: `id=eq.${id}`,
        },
        (payload) => {
          console.log("Auction update received:", payload);
          fetchAuction();
        }
      )
      .subscribe((status) => {
        console.log("Auction subscription status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  async function fetchAuction() {
    if (!id) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("auctions")
        .select(`
          *,
          categories (
            id,
            name,
            slug
          )
        `)
        .eq("id", id)
        .single();

      if (error) throw error;
      
      const transformed = transformAuction(data);
      console.log("Auction fetched:", {
        id: transformed.id,
        currentBid: transformed.currentBid,
        bidCount: transformed.bidCount,
        watchCount: transformed.watchCount,
      });
      setAuction(transformed);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { auction, loading, error, refetch: fetchAuction };
}

export function useUpcomingAuctions() {
  const [auctions, setAuctions] = useState<AuctionWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchUpcomingAuctions();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('upcoming-auctions-realtime', { config: { broadcast: { self: true } } })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'auctions',
        },
        (payload) => {
          console.log("Upcoming auction update received:", payload);
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            console.log("Upcoming auctions were updated, refetching...");
            fetchUpcomingAuctions();
          }
        }
      )
      .subscribe((status) => {
        console.log("Upcoming auctions subscription status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchUpcomingAuctions() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("auctions")
        .select(`
          *,
          categories (
            id,
            name,
            slug
          )
        `)
        .eq("is_live", false)
        .eq("is_ended", false)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      setAuctions((data || []).map(transformAuction));
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { auctions, loading, error, refetch: fetchUpcomingAuctions };
}

export function useCategories() {
  const [categories, setCategories] = useState<Tables<"categories">[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      
      setCategories(data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { categories, loading, error, refetch: fetchCategories };
}

export function usePlatformStats() {
  const [stats, setStats] = useState({
    activeAuctions: 0,
    totalBidders: 0,
    totalSales: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      setLoading(true);
      
      // Get active auctions count
      const { count: activeAuctions } = await supabase
        .from("auctions")
        .select("*", { count: "exact", head: true })
        .eq("is_live", true)
        .eq("is_ended", false);

      // Get total ended auctions value
      const { data: endedAuctions } = await supabase
        .from("auctions")
        .select("current_bid")
        .eq("is_ended", true);

      const totalSales = endedAuctions?.reduce(
        (acc, a) => acc + Number(a.current_bid), 
        0
      ) || 0;

      // Get unique bidders count
      const { count: totalBidders } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      setStats({
        activeAuctions: activeAuctions || 0,
        totalBidders: totalBidders || 0,
        totalSales,
      });
    } catch (err) {
      console.error("Error fetching stats:", err);
    } finally {
      setLoading(false);
    }
  }

  return { stats, loading };
}
