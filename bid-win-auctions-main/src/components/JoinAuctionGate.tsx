import { Button } from "@/components/ui/button";
import { Lock, LogIn, Shield, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

interface JoinAuctionGateProps {
  isAuthenticated: boolean;
  hasJoined: boolean;
  isJoining: boolean;
  error: string | null;
  onJoin: () => void;
  auctionTitle?: string;
}

/**
 * Component that implements FORWARD SECRECY UI
 * Users must join an auction before they can see bids
 */
export function JoinAuctionGate({
  isAuthenticated,
  hasJoined,
  isJoining,
  error,
  onJoin,
  auctionTitle,
}: JoinAuctionGateProps) {
  if (hasJoined) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-card rounded-2xl p-8 shadow-card border border-border"
    >
      <div className="text-center space-y-4">
        <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          <Lock className="h-8 w-8 text-primary" />
        </div>

        <div>
          <h3 className="font-display text-xl font-bold text-foreground mb-2">
            Join to View Bids
          </h3>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto">
            For security, bid information is encrypted until you join this auction.
            This ensures <span className="font-medium text-accent">forward secrecy</span> - 
            protecting bid privacy for all participants.
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 py-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-accent" />
            <span>LKH Encrypted</span>
          </div>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-1.5">
            <Eye className="h-4 w-4 text-accent" />
            <span>Forward Secrecy</span>
          </div>
        </div>

        {error && (
          <p className="text-destructive text-sm">{error}</p>
        )}

        {isAuthenticated ? (
          <Button
            variant="gold"
            size="lg"
            onClick={onJoin}
            disabled={isJoining}
            className="w-full sm:w-auto"
          >
            {isJoining ? (
              <>
                <Lock className="h-4 w-4 mr-2 animate-pulse" />
                Generating Secure Session...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 mr-2" />
                Join Auction Securely
              </>
            )}
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Sign in to join this auction and view bids
            </p>
            <Link to="/auth?mode=login">
              <Button variant="gold" size="lg" className="w-full sm:w-auto">
                <LogIn className="h-4 w-4 mr-2" />
                Sign In to Join
              </Button>
            </Link>
          </div>
        )}
      </div>
    </motion.div>
  );
}
