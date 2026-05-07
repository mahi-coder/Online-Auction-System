import { motion } from "framer-motion";
import { LucideIcon, Package, Search, Clock } from "lucide-react";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export const EmptyState = ({
  icon: Icon = Package,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
        <Icon className="h-10 w-10 text-muted-foreground" />
      </div>
      
      <h3 className="font-display text-xl font-bold text-foreground mb-2">
        {title}
      </h3>
      
      <p className="text-muted-foreground max-w-sm mb-6">
        {description}
      </p>
      
      {actionLabel && (actionHref || onAction) && (
        actionHref ? (
          <Link to={actionHref}>
            <Button variant="gold">{actionLabel}</Button>
          </Link>
        ) : (
          <Button variant="gold" onClick={onAction}>
            {actionLabel}
          </Button>
        )
      )}
    </motion.div>
  );
};

// Pre-configured empty states for common scenarios
export const NoAuctionsFound = ({ hasFilters }: { hasFilters?: boolean }) => (
  <EmptyState
    icon={hasFilters ? Search : Clock}
    title={hasFilters ? "No auctions found" : "No live auctions"}
    description={
      hasFilters
        ? "Try adjusting your search or filters to find what you're looking for."
        : "There are no live auctions at the moment. Check back soon for exciting new items!"
    }
    actionLabel={hasFilters ? "Clear filters" : undefined}
  />
);

export const NoBidsYet = () => (
  <EmptyState
    icon={Package}
    title="No bids yet"
    description="Be the first to place a bid on this item!"
  />
);

export const NoBidHistory = () => (
  <EmptyState
    icon={Clock}
    title="No bid history"
    description="You haven't placed any bids yet. Start bidding on live auctions to see your history here."
    actionLabel="Browse Auctions"
    actionHref="/"
  />
);
