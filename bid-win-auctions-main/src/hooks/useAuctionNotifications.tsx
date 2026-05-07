import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface NotificationData {
  id: string;
  type: "auction_live" | "auction_upcoming" | "auction_won" | "new_bid" | "auction_ended";
  title: string;
  message: string;
  auctionId?: string;
  auctionTitle?: string;
  timestamp: Date;
  isRead: boolean;
}

export function useAuctionNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Subscribe to notification broadcasts from useNotificationEmitter
    const notificationChannel = supabase
      .channel("notifications")
      .on(
        "broadcast",
        { event: "notification" },
        (payload) => {
          console.log("📢 Notification received via broadcast:", payload.payload);
          const notification = payload.payload;
          
          // Add notification if it's for this user or is a general notification
          if (!notification.userId || notification.userId === user.id) {
            addNotification({
              id: `${notification.type}-${notification.auctionId || Date.now()}`,
              type: notification.type,
              title: notification.title,
              message: notification.message,
              auctionId: notification.auctionId,
              auctionTitle: notification.auctionTitle,
              timestamp: new Date(),
              isRead: false,
            });
          }
        }
      )
      .subscribe();

    // Subscribe to auction updates (new auctions going live)
    const auctionChannel = supabase
      .channel("auction-notifications")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "auctions",
          filter: "is_live=eq.true",
        },
        (payload) => {
          const auction = payload.new;
          
          // Only notify if auction wasn't live before (is_live just changed to true)
          if (auction.is_live && !payload.old.is_live) {
            addNotification({
              id: `auction-live-${auction.id}`,
              type: "auction_live",
              title: "New Auction Live! 🚀",
              message: `${auction.title} is now live! Start bidding now.`,
              auctionId: auction.id,
              auctionTitle: auction.title,
              timestamp: new Date(),
              isRead: false,
            });
          }
        }
      )
      .subscribe();

    // Subscribe to upcoming auctions (auctions with end_time soon)
    const upcomingChannel = supabase
      .channel("upcoming-auctions")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "auctions",
        },
        (payload) => {
          const auction = payload.new;
          const endTime = new Date(auction.end_time);
          const hoursUntilEnd = (endTime.getTime() - new Date().getTime()) / (1000 * 60 * 60);

          // Notify if auction is starting soon (within 24 hours)
          if (hoursUntilEnd > 0 && hoursUntilEnd <= 24 && auction.is_live) {
            addNotification({
              id: `auction-upcoming-${auction.id}`,
              type: "auction_upcoming",
              title: "Auction Starting Soon! ⏰",
              message: `${auction.title} starts in ${Math.round(hoursUntilEnd)} hours.`,
              auctionId: auction.id,
              auctionTitle: auction.title,
              timestamp: new Date(),
              isRead: false,
            });
          }
        }
      )
      .subscribe();

    // Subscribe to winner updates (user wins an auction)
    const winnerChannel = supabase
      .channel(`user-wins-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "auctions",
          filter: `winner_id=eq.${user.id}`,
        },
        (payload) => {
          const auction = payload.new;
          
          // Notify only if winner was just set
          if (auction.winner_id === user.id && !payload.old.winner_id) {
            addNotification({
              id: `auction-won-${auction.id}`,
              type: "auction_won",
              title: "Congratulations! 🎉",
              message: `You won the auction for ${auction.title}! Final bid: $${Number(auction.current_bid).toLocaleString()}`,
              auctionId: auction.id,
              auctionTitle: auction.title,
              timestamp: new Date(),
              isRead: false,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationChannel);
      supabase.removeChannel(auctionChannel);
      supabase.removeChannel(upcomingChannel);
      supabase.removeChannel(winnerChannel);
    };
  }, [user]);

  const addNotification = (notification: NotificationData) => {
    setNotifications((prev) => {
      // Avoid duplicates
      if (prev.some((n) => n.id === notification.id)) {
        return prev;
      }
      return [notification, ...prev];
    });
    setUnreadCount((prev) => prev + 1);

    // Notifications no longer auto-remove - user must manually clear them
    console.log("Notification added:", notification.id);
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  return {
    notifications,
    unreadCount,
    removeNotification,
    markAsRead,
    clearAll,
    addNotification,
  };
}

// Separate hook for bid notifications
export function useBidNotifications(auctionId?: string) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);

  useEffect(() => {
    if (!auctionId || !user) return;

    const bidChannel = supabase
      .channel(`bids-${auctionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bids",
          filter: `auction_id=eq.${auctionId}`,
        },
        (payload) => {
          const bid = payload.new;

          // Notify user if someone else placed a bid higher than theirs
          if (bid.bidder_id !== user.id) {
            addNotification({
              id: `new-bid-${bid.id}`,
              type: "new_bid",
              title: "New Bid Placed 💰",
              message: `Someone placed a bid of $${Number(bid.amount).toLocaleString()}. You've been outbid!`,
              auctionId,
              timestamp: new Date(),
              isRead: false,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(bidChannel);
    };
  }, [auctionId, user]);

  const addNotification = (notification: NotificationData) => {
    setNotifications((prev) => [notification, ...prev]);
    // Notifications no longer auto-remove - user must manually clear them
    console.log("Bid notification added:", notification.id);
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return { notifications, removeNotification };
}
