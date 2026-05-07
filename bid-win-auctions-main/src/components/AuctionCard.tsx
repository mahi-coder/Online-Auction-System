import { motion } from "framer-motion";
import { Heart, Eye } from "lucide-react";
import { LiveIndicator } from "./LiveIndicator";
import { CountdownTimer } from "./CountdownTimer";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";

export interface Auction {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  currentBid: number;
  startingBid: number;
  bidCount: number;
  endTime: Date;
  isLive: boolean;
  category: string;
  watchCount: number;
}

interface AuctionCardProps {
  auction: Auction;
  index?: number;
}

export const AuctionCard = ({ auction, index = 0 }: AuctionCardProps) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Check if auction has ended
  const hasEnded = new Date() > auction.endTime;
  const hasBids = auction.bidCount > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="group relative overflow-hidden rounded-xl bg-card shadow-card hover:shadow-elevated transition-all duration-300"
    >
      {/* Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={auction.imageUrl || "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600"}
          alt={auction.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600";
          }}
        />
        
        {/* Live Badge */}
        {auction.isLive && !hasEnded && (
          <div className="absolute top-3 left-3 bg-card/95 backdrop-blur-sm rounded-full px-3 py-1.5">
            <LiveIndicator size="sm" />
          </div>
        )}

        {/* Ended Badge */}
        {hasEnded && (
          <div className="absolute top-3 left-3 bg-muted/95 backdrop-blur-sm rounded-full px-3 py-1.5">
            <span className="text-xs font-medium text-muted-foreground">Ended</span>
          </div>
        )}

        {/* Category Badge */}
        <div className="absolute top-3 right-3 bg-primary/90 backdrop-blur-sm text-primary-foreground text-xs font-medium px-3 py-1.5 rounded-full">
          {auction.category}
        </div>

        {/* Overlay on Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Quick Action Buttons */}
        <div className="absolute bottom-3 left-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-4 group-hover:translate-y-0">
          <Link to={`/auction/${auction.id}`} className="flex-1">
            <Button variant="gold" size="sm" className="w-full">
              {hasEnded ? "View Details" : "Place Bid"}
            </Button>
          </Link>
          <Button variant="secondary" size="icon" className="shrink-0">
            <Heart className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-card-foreground line-clamp-1 group-hover:text-accent transition-colors">
            {auction.title}
          </h3>
          <div className="flex items-center gap-1 text-muted-foreground text-sm">
            {/* Removed watching count */}
          </div>
        </div>

        <p className="text-sm text-muted-foreground line-clamp-2">
          {auction.description || "No description available"}
        </p>

        {/* Bid Info */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              {hasEnded
                ? "Final Bid"
                : hasBids
                  ? "Current Bid"
                  : "Starting Price"}
            </p>
            <p className="text-xl font-bold text-gradient-gold">
              {formatCurrency(hasBids ? auction.currentBid : auction.startingBid)}
            </p>
            <p className="text-xs text-muted-foreground">Bids: {auction.bidCount}</p>
          </div>

          <div className="text-right">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              {hasEnded ? "Ended" : auction.isLive ? "Ends In" : "Starting In"}
            </p>
            {!hasEnded ? (
              <CountdownTimer endTime={auction.endTime} size="sm" />
            ) : (
              <span className="text-sm font-medium text-muted-foreground">Auction Closed</span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
