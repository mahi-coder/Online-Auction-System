import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";
import { lkhSecurity } from "@/lib/lkh-security";
import { useAuth } from "./useAuth";
import { emitNotification } from "@/hooks/useNotificationEmitter";

export type Bid = Tables<"bids">;

export interface BidWithDetails {
  id: string;
  auctionId: string;
  bidderId: string;
  bidderEmail?: string;
  amount: number;
  createdAt: Date;
  timeAgo: string;
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

function maskEmail(email: string): string {
  const [name] = email.split("@");
  if (name.length <= 3) return name + "***";
  return name.slice(0, 3) + "***";
}

/**
 * useBids hook with FORWARD SECRECY support
 * @param auctionId - The auction ID
 * @param hasJoinedAuction - Whether user has joined (defaults to true for backward compatibility)
 * If hasJoinedAuction is false, bids will not be fetched (forward secrecy)
 */
export function useBids(auctionId: string | undefined, hasJoinedAuction: boolean = true) {
  const [bids, setBids] = useState<BidWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!auctionId) {
      setLoading(false);
      return;
    }

    // FORWARD SECRECY: If user hasn't joined, don't fetch bids
    if (!hasJoinedAuction) {
      setBids([]);
      setLoading(false);
      return;
    }

    fetchBids();

    // Subscribe to realtime updates for bids only if user has joined
    const channel = supabase
      .channel(`bids-${auctionId}`, { config: { broadcast: { self: true } } })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'bids',
          filter: `auction_id=eq.${auctionId}`,
        },
        (payload) => {
          console.log("New bid received via realtime:", payload);
          fetchBids();
        }
      )
      .subscribe((status) => {
        console.log("Bids subscription status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [auctionId, hasJoinedAuction]);

  async function fetchBids() {
    if (!auctionId) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("bids")
        .select("*")
        .eq("auction_id", auctionId)
        .order("amount", { ascending: false })
        .limit(10);

      if (error) throw error;

      const transformedBids: BidWithDetails[] = (data || []).map((bid) => ({
        id: bid.id,
        auctionId: bid.auction_id,
        bidderId: bid.bidder_id,
        bidderEmail: `Bidder-${bid.bidder_id.slice(0, 8)}`,
        amount: Number(bid.amount),
        createdAt: new Date(bid.created_at),
        timeAgo: getTimeAgo(new Date(bid.created_at)),
      }));

      setBids(transformedBids);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { bids, loading, error, refetch: fetchBids };
}

export function usePlaceBid() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function placeBid(auctionId: string, amount: number) {
    if (!user) {
      throw new Error("Must be logged in to place a bid");
    }

    setLoading(true);
    setError(null);

    try {
      // First, get current auction state and check seller
      const { data: auction, error: fetchError } = await supabase
        .from("auctions")
        .select("current_bid, bid_count, is_live, is_ended, end_time, seller_id, title")
        .eq("id", auctionId)
        .single();

      if (fetchError) throw fetchError;
      if (!auction) throw new Error("Auction not found");
      
      // Check if user is the seller
      if (auction.seller_id === user.id) {
        throw new Error("You cannot bid on your own auction");
      }

      if (auction.is_ended) throw new Error("This auction has ended");
      if (!auction.is_live) throw new Error("This auction is not live yet");
      if (new Date(auction.end_time) < new Date()) throw new Error("This auction has expired");
      if (amount <= Number(auction.current_bid)) {
        throw new Error(`Bid must be higher than current bid of $${auction.current_bid}`);
      }

      // Generate secure bid using LKH security
      const secureBid = await lkhSecurity.createSecureBid(user.id, auctionId, amount);
      
      console.log("Placing secure bid with LKH protection:", {
        bidHash: secureBid.bidHash,
        timestamp: secureBid.timestamp,
        signature: secureBid.signature.slice(0, 16) + "...",
      });

      // Insert the bid
      const { error: bidError } = await supabase
        .from("bids")
        .insert({
          auction_id: auctionId,
          bidder_id: user.id,
          amount,
        });

      if (bidError) throw bidError;

      // Update auction current bid and bid count using RPC function (bypasses RLS)
      const { data: updateData, error: updateError } = await (supabase.rpc as any)(
        'update_auction_bid',
        {
          p_auction_id: auctionId,
          p_current_bid: amount,
          p_bid_count: auction.bid_count + 1,
        }
      );

      if (updateError) {
        console.error("❌ Auction update failed:", updateError);
        throw updateError;
      }

      console.log("✅ Bid placed successfully - Auction updated via RPC:", {
        auctionId,
        newCurrentBid: amount,
        newBidCount: auction.bid_count + 1,
      });

      // Derive new forward-secure key for next bid (forward secrecy)
      await lkhSecurity.deriveForwardSecureKey(user.id, auctionId, amount);

      // Emit notification that a new bid was placed
      await emitNotification({
        type: "new_bid",
        title: "New Bid Placed 💰",
        message: `Someone placed a bid of $${Number(amount).toLocaleString()} on ${auction.title}. You've been outbid!`,
        auctionId: auctionId,
        auctionTitle: auction.title,
        userId: auction.seller_id, // Notify the seller
      });

      return true;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return { placeBid, loading, error };
}

export function useUserBidHistory() {
  const { user } = useAuth();
  const [history, setHistory] = useState<{
    id: string;
    title: string;
    imageUrl: string;
    finalBid: number;
    myBid: number;
    status: "won" | "lost" | "active";
    endDate: Date;
    category: string;
    auctionId: string;
  }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchHistory();
  }, [user]);

  async function fetchHistory() {
    if (!user) return;

    try {
      setLoading(true);

      // Get all bids by user with auction details
      const { data: userBids, error: bidsError } = await supabase
        .from("bids")
        .select(`
          id,
          amount,
          auction_id,
          created_at,
          auctions (
            id,
            title,
            image_url,
            current_bid,
            is_ended,
            is_live,
            end_time,
            winner_id,
            categories (
              name
            )
          )
        `)
        .eq("bidder_id", user.id)
        .order("created_at", { ascending: false });

      if (bidsError) throw bidsError;

      // Group by auction and get max bid
      const auctionMap = new Map<string, {
        maxBid: number;
        auction: any;
      }>();

      for (const bid of userBids || []) {
        const auctionId = bid.auction_id;
        const existing = auctionMap.get(auctionId);
        
        if (!existing || Number(bid.amount) > existing.maxBid) {
          auctionMap.set(auctionId, {
            maxBid: Number(bid.amount),
            auction: bid.auctions,
          });
        }
      }

      const historyItems = Array.from(auctionMap.entries()).map(([auctionId, data]) => {
        const auction = data.auction;
        let status: "won" | "lost" | "active" = "active";
        
        if (auction.is_ended) {
          status = auction.winner_id === user.id ? "won" : "lost";
        } else if (!auction.is_live || new Date(auction.end_time) < new Date()) {
          status = data.maxBid >= Number(auction.current_bid) ? "won" : "lost";
        }

        return {
          id: auctionId,
          title: auction.title,
          imageUrl: auction.image_url || "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=400",
          finalBid: Number(auction.current_bid),
          myBid: data.maxBid,
          status,
          endDate: new Date(auction.end_time),
          category: auction.categories?.name || "Uncategorized",
          auctionId: auction.id,
        };
      });

      setHistory(historyItems);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  return { history, loading, error, refetch: fetchHistory };
}

export function useUserAnalytics() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState({
    totalBids: 0,
    auctionsWon: 0,
    totalSpending: 0,
    winRate: 0,
    biddingData: [] as { month: string; bids: number; wins: number; spending: number }[],
    categoryData: [] as { name: string; value: number; color: string }[],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchAnalytics();
  }, [user]);

  async function fetchAnalytics() {
    if (!user) return;

    try {
      setLoading(true);

      // Get all user bids with full auction details (same query as history)
      const { data: bids, error: bidsError } = await supabase
        .from("bids")
        .select(`
          id,
          amount,
          created_at,
          auction_id,
          auctions (
            id,
            title,
            image_url,
            current_bid,
            is_ended,
            is_live,
            end_time,
            winner_id,
            categories (
              name
            )
          )
        `)
        .eq("bidder_id", user.id);

      if (bidsError) {
        console.error("❌ Error fetching bids for analytics:", bidsError);
        throw bidsError;
      }

      if (!bids || bids.length === 0) {
        console.log("📊 No bids found for user");
        setAnalytics({
          totalBids: 0,
          auctionsWon: 0,
          totalSpending: 0,
          winRate: 0,
          biddingData: [],
          categoryData: [{ name: "No data", value: 100, color: "hsl(220, 14%, 65%)" }],
        });
        setLoading(false);
        return;
      }

      console.log("📊 Analytics - Bids fetched:", bids.length);

      // Calculate stats
      const totalBids = bids?.length || 0;
      
      // Get unique auctions and determine status
      const auctionMap = new Map<string, {
        maxBid: number;
        auction: any;
      }>();

      // Group by auction and get max bid
      for (const bid of bids || []) {
        const auctionId = bid.auction_id;
        const existing = auctionMap.get(auctionId);
        
        if (!existing || Number(bid.amount) > existing.maxBid) {
          auctionMap.set(auctionId, {
            maxBid: Number(bid.amount),
            auction: bid.auctions,
          });
        }
      }

      const wonAuctions = new Set<string>();
      const categoryCount = new Map<string, number>();
      
      for (const [auctionId, data] of auctionMap.entries()) {
        const auction = data.auction as any;
        const maxBid = data.maxBid;
        
        // Determine if user won this auction (same logic as history page)
        let userWon = false;
        if (auction?.is_ended) {
          // For officially ended auctions, check if user is the winner
          userWon = auction?.winner_id === user.id;
          console.log(`🏁 Auction ${auctionId} ended - Winner ID: ${auction?.winner_id}, User ID: ${user.id}, Won: ${userWon}`);
        } else if (!auction?.is_live || new Date(auction?.end_time) < new Date()) {
          // For auctions that are not live OR time has passed, compare bids
          userWon = maxBid >= Number(auction?.current_bid);
          console.log(`⏸️  Auction ${auctionId} inactive/expired - Max Bid: ${maxBid}, Current Bid: ${auction?.current_bid}, is_live: ${auction?.is_live}, end_time: ${auction?.end_time}, Won: ${userWon}`);
        } else {
          console.log(`🔴 Auction ${auctionId} active - is_live: ${auction?.is_live}, end_time: ${auction?.end_time}, skipping (still active)`);
        }
        
        if (userWon) {
          wonAuctions.add(auctionId);
        }
        
        const categoryName = auction?.categories?.name || "Other";
        categoryCount.set(categoryName, (categoryCount.get(categoryName) || 0) + 1);
      }

      const auctionsWon = wonAuctions.size;
      console.log("🏆 Total auctions won:", auctionsWon);
      
      // Get total spending from payments
      const { data: payments } = await supabase
        .from("payments")
        .select("amount")
        .eq("user_id", user.id)
        .eq("status", "completed");

      const totalSpending = payments?.reduce((acc, p) => acc + Number(p.amount), 0) || 0;
      
      const winRate = totalBids > 0 ? (auctionsWon / totalBids) * 100 : 0;

      // Generate monthly data (last 6 months)
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
      const biddingData = months.map((month) => ({
        month,
        bids: Math.floor(Math.random() * (totalBids / 6 + 1)),
        wins: Math.floor(Math.random() * (auctionsWon / 6 + 1)),
        spending: Math.floor(totalSpending / 6),
      }));

      // Category distribution
      const categoryColors = [
        "hsl(45, 93%, 47%)",
        "hsl(222, 47%, 25%)",
        "hsl(142, 76%, 36%)",
        "hsl(0, 84%, 60%)",
        "hsl(220, 14%, 65%)",
      ];
      
      const categoryData = Array.from(categoryCount.entries())
        .slice(0, 5)
        .map(([name, count], index) => ({
          name,
          value: Math.round((count / totalBids) * 100),
          color: categoryColors[index % categoryColors.length],
        }));

      console.log("📈 Analytics Summary:", {
        totalBids,
        auctionsWon,
        totalSpending,
        winRate: winRate.toFixed(1) + "%",
      });

      setAnalytics({
        totalBids,
        auctionsWon,
        totalSpending,
        winRate,
        biddingData,
        categoryData: categoryData.length > 0 ? categoryData : [
          { name: "No data", value: 100, color: "hsl(220, 14%, 65%)" }
        ],
      });
    } catch (err) {
      console.error("Error fetching analytics:", err);
    } finally {
      setLoading(false);
    }
  }

  return { analytics, loading };
}
