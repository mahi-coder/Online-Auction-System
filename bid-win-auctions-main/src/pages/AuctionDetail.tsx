import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Heart, Share2, Users, TrendingUp, AlertCircle, Loader2, Power, Zap, Clock } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { LiveIndicator } from "@/components/LiveIndicator";
import { CountdownTimer } from "@/components/CountdownTimer";
import { JoinAuctionGate } from "@/components/JoinAuctionGate";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import { useAuction } from "@/hooks/useAuctions";
import { useBids, usePlaceBid } from "@/hooks/useBids";
import { useAuctionSession } from "@/hooks/useAuctionSession";
import { useBidNotifications } from "@/hooks/useAuctionNotifications";
import { useEndAuction } from "@/hooks/useEndAuction";
import { useMakeAuctionLive } from "@/hooks/useMakeAuctionLive";
import { supabase } from "@/integrations/supabase/client";

const AuctionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Auction session with LKH forward secrecy
  const { 
    hasJoined, 
    isJoining, 
    error: sessionError, 
    joinAuction, 
    isAuthenticated 
  } = useAuctionSession(id);
  
  const { auction, loading: auctionLoading, error: auctionError, refetch: refetchAuction } = useAuction(id);
  
  // FORWARD SECRECY: Pass hasJoined to control bid visibility
  const { bids, loading: bidsLoading, refetch: refetchBids } = useBids(id, hasJoined);
  const { placeBid, loading: placingBid } = usePlaceBid();
  
  // Bid notifications
  const { notifications: bidNotifications } = useBidNotifications(id);
  
  // End auction hook
  const { endAuction, loading: endingAuction, error: endError } = useEndAuction();
  
  // Make auction live hook
  const { makeAuctionLive, loading: makingLive, error: makeLiveError } = useMakeAuctionLive();

  const [bidAmount, setBidAmount] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [showMakeLiveDialog, setShowMakeLiveDialog] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState("24");

  // Initialize bid amount when auction loads, and update when current bid changes
  useEffect(() => {
    if (auction) {
      const newBidAmount = auction.currentBid + auction.bidIncrement;
      setBidAmount(newBidAmount);
      console.log("Updated bid amount to:", newBidAmount, "from current bid:", auction.currentBid);
    }
  }, [auction?.currentBid, auction?.bidIncrement]);

  // Check if auction is in watchlist
  useEffect(() => {
    if (user && id) {
      checkWatchlist();
    }
  }, [user, id]);

  async function checkWatchlist() {
    if (!user || !id) return;
    
    const { data } = await supabase
      .from("watchlist")
      .select("id")
      .eq("user_id", user.id)
      .eq("auction_id", id)
      .maybeSingle();
    
    setIsInWatchlist(!!data);
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handlePlaceBid = async () => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Sign in required",
        description: "Please sign in to place a bid.",
      });
      navigate("/auth");
      return;
    }

    if (!hasJoined) {
      toast({
        variant: "destructive",
        title: "Join required",
        description: "Please join the auction first to place a bid.",
      });
      return;
    }

    if (!auction) return;

    if (bidAmount <= auction.currentBid) {
      toast({
        variant: "destructive",
        title: "Invalid bid",
        description: `Your bid must be higher than ${formatCurrency(auction.currentBid)}`,
      });
      return;
    }

    try {
      await placeBid(id!, bidAmount);
      
      // Refetch auction data to update current bid, bid count, and watch count
      console.log("Refetching auction and bids after bid...");
      const updatedAuction = await refetchAuction();
      if (hasJoined) {
        await refetchBids();
      }
      console.log("Auction and bids refetch complete", { updatedAuction });
      
      toast({
        title: "Bid placed successfully!",
        description: `You are now the highest bidder at ${formatCurrency(bidAmount)}`,
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Bid failed",
        description: err.message || "Failed to place bid. Please try again.",
      });
    }
  };

  const handleToggleWatchlist = async () => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Sign in required",
        description: "Please sign in to add items to your watchlist.",
      });
      navigate("/auth");
      return;
    }

    if (!id) return;

    try {
      if (isInWatchlist) {
        await supabase
          .from("watchlist")
          .delete()
          .eq("user_id", user.id)
          .eq("auction_id", id);
        
        setIsInWatchlist(false);
        toast({
          title: "Removed from watchlist",
          description: "This item has been removed from your watchlist.",
        });
      } else {
        await supabase
          .from("watchlist")
          .insert({ user_id: user.id, auction_id: id });
        
        setIsInWatchlist(true);
        toast({
          title: "Added to watchlist",
          description: "This item has been added to your watchlist.",
        });
      }
    } catch (err) {
      console.error("Watchlist error:", err);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: auction?.title,
          text: `Check out this auction: ${auction?.title}`,
          url,
        });
      } catch (err) {
        console.error("Share failed:", err);
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link copied!",
        description: "Auction link has been copied to your clipboard.",
      });
    }
  };

  const handleEndAuction = async () => {
    if (!id) return;

    // Confirmation dialog
    const confirmed = window.confirm(
      "Are you sure you want to end this auction now? This action cannot be undone."
    );

    if (!confirmed) return;

    const success = await endAuction(id);

    if (success) {
      toast({
        title: "Auction ended successfully",
        description: "The auction has been ended and a winner has been determined.",
      });
      // Refresh the auction data
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } else {
      toast({
        variant: "destructive",
        title: "Failed to end auction",
        description: endError || "An error occurred while ending the auction.",
      });
    }
  };

  const handleMakeAuctionLive = async () => {
    if (!id) return;

    const success = await makeAuctionLive(id, Number(selectedDuration));

    if (success) {
      toast({
        title: "Auction is now live!",
        description: `Your auction will run for ${selectedDuration} hours and is now accepting bids.`,
      });
      setShowMakeLiveDialog(false);
      setSelectedDuration("24");
      // Refresh auction data
      setTimeout(() => {
        refetchAuction();
      }, 500);
    } else {
      toast({
        variant: "destructive",
        title: "Failed to make auction live",
        description: makeLiveError || "An error occurred while activating the auction.",
      });
    }
  };

  // Loading state
  if (auctionLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
        <Footer />
      </div>
    );
  }

  // Error state
  if (auctionError || !auction) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Auction Not Found</h1>
          <p className="text-muted-foreground mb-8">
            The auction you're looking for doesn't exist or has been removed.
          </p>
          <Link to="/">
            <Button variant="gold">Back to Auctions</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const images = auction.images.length > 0 
    ? auction.images 
    : [auction.imageUrl];

  const hasEnded = auction.isEnded || new Date() > auction.endTime;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Auctions
        </Link>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left - Images */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted">
              <img
                src={images[selectedImage]}
                alt={auction.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600";
                }}
              />
              {auction.isLive && !hasEnded && (
                <div className="absolute top-4 left-4 bg-card/95 backdrop-blur-sm rounded-full px-4 py-2">
                  <LiveIndicator />
                </div>
              )}
              {hasEnded && (
                <div className="absolute top-4 left-4 bg-muted/95 backdrop-blur-sm rounded-full px-4 py-2">
                  <span className="text-sm font-medium text-muted-foreground">Ended</span>
                </div>
              )}
            </div>
            
            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`aspect-square w-20 rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImage === i ? "border-accent" : "border-transparent"
                    }`}
                  >
                    <img 
                      src={img} 
                      alt="" 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=200";
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Right - Details */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div>
              <span className="inline-block bg-accent/10 text-accent text-sm font-medium px-3 py-1 rounded-full mb-3">
                {auction.category}
              </span>
              <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
                {auction.title}
              </h1>
              <p className="text-muted-foreground">{auction.description}</p>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{auction.watchCount} watching</span>
              </div>
              <div className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4" />
                <span>{auction.bidCount} bids</span>
              </div>
            </div>

            {/* Current Bid Card */}
            <div className="bg-card rounded-2xl p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">
                    {hasEnded ? "Final Bid" : "Current Bid"}
                  </p>
                  <p className="text-4xl font-bold text-gradient-gold">
                    {formatCurrency(auction.currentBid > 0 ? auction.currentBid : auction.startingBid)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground uppercase tracking-wider mb-2">
                    {hasEnded ? "Ended" : "Time Left"}
                  </p>
                  {!hasEnded ? (
                    <CountdownTimer endTime={auction.endTime} size="md" />
                  ) : (
                    <span className="text-lg font-medium text-muted-foreground">Auction Closed</span>
                  )}
                </div>
              </div>

              {/* FORWARD SECRECY: Require join before bidding */}
              {!hasEnded && auction.isLive && hasJoined && user?.id !== auction.sellerId && (
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
                      <Input
                        type="number"
                        value={bidAmount}
                        onChange={(e) => setBidAmount(Number(e.target.value))}
                        className="pl-8 h-14 text-xl font-semibold"
                        min={auction.currentBid + auction.bidIncrement}
                        step={auction.bidIncrement}
                      />
                    </div>
                    <Button
                      variant="gold"
                      size="lg"
                      className="h-14 px-8"
                      onClick={handlePlaceBid}
                      disabled={placingBid}
                    >
                      {placingBid ? "Placing..." : "Place Bid"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Minimum increment: {formatCurrency(auction.bidIncrement)}
                  </p>
                </div>
              )}

              {/* Upcoming Auction Message - Cannot bid */}
              {!auction.isLive && !hasEnded && (
                <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                  <p className="font-semibold text-blue-600">This is an upcoming auction</p>
                  <p className="text-sm text-muted-foreground mt-1">Bidding will open when the auction goes live.</p>
                </div>
              )}

              {hasEnded && (
                <div className="p-4 bg-muted rounded-lg text-center">
                  <p className="font-semibold">This auction has ended</p>
                </div>
              )}

              {user?.id === auction.sellerId && !hasEnded && (
                <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
                  <p className="font-semibold text-accent">You cannot bid on your own auction</p>
                </div>
              )}

              {/* Quick Bid Buttons - only if joined and not seller */}
              {!hasEnded && auction.isLive && hasJoined && user?.id !== auction.sellerId && (
                <div className="flex gap-2">
                  {[1, 2, 5].map((multiplier) => (
                    <Button
                      key={multiplier}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setBidAmount(auction.currentBid + auction.bidIncrement * multiplier)}
                    >
                      +{formatCurrency(auction.bidIncrement * multiplier)}
                    </Button>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="flex-1"
                  onClick={handleToggleWatchlist}
                >
                  <Heart className={`h-5 w-5 mr-2 ${isInWatchlist ? "fill-destructive text-destructive" : ""}`} />
                  {isInWatchlist ? "In Watchlist" : "Add to Watchlist"}
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="flex-1"
                  onClick={handleShare}
                >
                  <Share2 className="h-5 w-5 mr-2" />
                  Share
                </Button>
              </div>

              {/* Make Auction Live Button - Only for seller on upcoming auctions */}
              {user?.id === auction.sellerId && !hasEnded && !auction.isLive && (
                <Button 
                  variant="default"
                  size="lg" 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={() => setShowMakeLiveDialog(true)}
                  disabled={makingLive}
                >
                  <Zap className="h-5 w-5 mr-2" />
                  {makingLive ? "Activating..." : "Make Auction Live"}
                </Button>
              )}

              {/* End Auction Button - Only for seller on live auctions */}
              {user?.id === auction.sellerId && !hasEnded && auction.isLive && (
                <Button 
                  variant="destructive" 
                  size="lg" 
                  className="w-full"
                  onClick={handleEndAuction}
                  disabled={endingAuction}
                >
                  <Power className="h-5 w-5 mr-2" />
                  {endingAuction ? "Ending..." : "End Auction Now"}
                </Button>
              )}
            </div>

            {/* FORWARD SECRECY GATE: Join required to see bids */}
            {!hasJoined && !hasEnded && (
              <JoinAuctionGate
                isAuthenticated={isAuthenticated}
                hasJoined={hasJoined}
                isJoining={isJoining}
                error={sessionError}
                onJoin={joinAuction}
                auctionTitle={auction.title}
              />
            )}

            {/* Bid History - only visible after joining (forward secrecy) */}
            {hasJoined && (
              <div className="bg-card rounded-2xl p-6 shadow-card">
                <h3 className="font-semibold text-lg mb-4">Recent Bids</h3>
                {bidsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : bids.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    No bids yet. Be the first to bid!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {bids.map((bid, i) => (
                      <div
                        key={bid.id}
                        className={`flex items-center justify-between py-2 ${
                          i === 0 ? "animate-bid-flash rounded-lg px-2" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                            i === 0 ? "bg-accent text-primary" : "bg-muted text-muted-foreground"
                          }`}>
                            {i + 1}
                          </div>
                          <span className="font-medium">{bid.bidderEmail}</span>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${i === 0 ? "text-gradient-gold" : ""}`}>
                            {formatCurrency(bid.amount)}
                          </p>
                          <p className="text-xs text-muted-foreground">{bid.timeAgo}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* If auction ended, show bids to everyone */}
            {hasEnded && !hasJoined && (
              <div className="bg-card rounded-2xl p-6 shadow-card">
                <h3 className="font-semibold text-lg mb-4">Final Results</h3>
                <p className="text-muted-foreground text-center py-4">
                  This auction has ended. Sign in to view results.
                </p>
              </div>
            )}

            {/* Make Auction Live Dialog */}
            <Dialog open={showMakeLiveDialog} onOpenChange={setShowMakeLiveDialog}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Set Auction Duration</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Select how long you want this auction to run:
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="duration" className="text-foreground font-medium">
                      Duration
                    </Label>
                    <Select value={selectedDuration} onValueChange={setSelectedDuration}>
                      <SelectTrigger id="duration">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0.083">5 minutes</SelectItem>
                        <SelectItem value="1">1 hour</SelectItem>
                        <SelectItem value="6">6 hours</SelectItem>
                        <SelectItem value="12">12 hours</SelectItem>
                        <SelectItem value="24">24 hours</SelectItem>
                        <SelectItem value="48">48 hours</SelectItem>
                        <SelectItem value="72">72 hours</SelectItem>
                        <SelectItem value="168">7 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="p-4 bg-muted/50 rounded-lg border border-border">
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <Clock className="h-4 w-4 text-gold" />
                      <span>
                        This auction will run for{" "}
                        <span className="font-semibold">
                          {selectedDuration === "0.083"
                            ? "5 minutes"
                            : selectedDuration === "1"
                            ? "1 hour"
                            : selectedDuration === "6"
                            ? "6 hours"
                            : selectedDuration === "12"
                            ? "12 hours"
                            : selectedDuration === "24"
                            ? "24 hours"
                            : selectedDuration === "48"
                            ? "48 hours"
                            : selectedDuration === "72"
                            ? "72 hours"
                            : "7 days"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <DialogClose asChild>
                      <Button variant="outline" className="flex-1">
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button
                      variant="gold"
                      className="flex-1"
                      onClick={handleMakeAuctionLive}
                      disabled={makingLive}
                    >
                      {makingLive ? "Activating..." : "Go Live"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </motion.div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AuctionDetail;
