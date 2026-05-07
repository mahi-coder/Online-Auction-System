import { useState, useEffect, useCallback } from "react";
import { lkhSecurity, SessionKey } from "@/lib/lkh-security";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface AuctionSessionState {
  hasJoined: boolean;
  sessionKey: SessionKey | undefined;
  isJoining: boolean;
  error: string | null;
}

/**
 * Hook to manage user's auction session with LKH security
 * Implements FORWARD SECRECY - users cannot see bids until they join
 */
export function useAuctionSession(auctionId: string | undefined) {
  const { user } = useAuth();
  const [state, setState] = useState<AuctionSessionState>({
    hasJoined: false,
    sessionKey: undefined,
    isJoining: false,
    error: null,
  });

  // Check if user has already joined this auction
  useEffect(() => {
    if (!user || !auctionId) {
      setState(prev => ({ ...prev, hasJoined: false, sessionKey: undefined }));
      return;
    }

    // Check for existing session key
    const existingSession = lkhSecurity.getSessionKey(user.id, auctionId);
    if (existingSession) {
      setState({
        hasJoined: true,
        sessionKey: existingSession,
        isJoining: false,
        error: null,
      });
    } else {
      setState(prev => ({ ...prev, hasJoined: false, sessionKey: undefined }));
    }
  }, [user, auctionId]);

  /**
   * Join auction - triggers LKH key generation
   * After joining, user gains access to view bids (forward secrecy)
   */
  const joinAuction = useCallback(async () => {
    if (!user || !auctionId) {
      setState(prev => ({ ...prev, error: "User must be authenticated to join auction" }));
      return false;
    }

    setState(prev => ({ ...prev, isJoining: true, error: null }));

    try {
      // Generate session key with LKH (implements backward secrecy for group)
      const sessionKey = await lkhSecurity.userJoinAuction(user.id, auctionId);
      
      // Log join event (for audit purposes)
      console.log("LKH Security: User joined auction with forward secrecy enabled");
      
      // Update watchlist to track participation
      await supabase
        .from("watchlist")
        .upsert({ user_id: user.id, auction_id: auctionId }, { onConflict: "user_id,auction_id" })
        .select();

      const session = lkhSecurity.getSessionKey(user.id, auctionId);
      
      setState({
        hasJoined: true,
        sessionKey: session,
        isJoining: false,
        error: null,
      });

      return true;
    } catch (err) {
      console.error("Failed to join auction:", err);
      setState(prev => ({
        ...prev,
        isJoining: false,
        error: "Failed to join auction securely. Please try again.",
      }));
      return false;
    }
  }, [user, auctionId]);

  /**
   * Leave auction - triggers key regeneration (forward secrecy for departed user)
   */
  const leaveAuction = useCallback(async () => {
    if (!user || !auctionId) return;

    try {
      await lkhSecurity.userLeaveAuction(user.id, auctionId);
      
      // Remove from watchlist
      await supabase
        .from("watchlist")
        .delete()
        .eq("user_id", user.id)
        .eq("auction_id", auctionId);

      setState({
        hasJoined: false,
        sessionKey: undefined,
        isJoining: false,
        error: null,
      });

      console.log("LKH Security: User left auction, keys regenerated for forward secrecy");
    } catch (err) {
      console.error("Failed to leave auction:", err);
    }
  }, [user, auctionId]);

  return {
    ...state,
    joinAuction,
    leaveAuction,
    isAuthenticated: !!user,
  };
}
