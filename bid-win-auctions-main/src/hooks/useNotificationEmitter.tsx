import { supabase } from "@/integrations/supabase/client";

export interface NotificationPayload {
  type: "auction_live" | "auction_upcoming" | "auction_won" | "new_bid" | "auction_ended";
  title: string;
  message: string;
  auctionId?: string;
  auctionTitle?: string;
  userId?: string;
  data?: Record<string, any>;
}

/**
 * Emit a notification through Supabase Realtime channel
 * This allows notifications to be delivered to all connected clients
 */
export async function emitNotification(notification: NotificationPayload) {
  try {
    const channel = supabase.channel("notifications");
    
    await channel.send({
      type: "broadcast",
      event: "notification",
      payload: {
        ...notification,
        timestamp: new Date().toISOString(),
      },
    });

    console.log("✅ Notification emitted:", notification.type);
  } catch (err) {
    console.error("❌ Failed to emit notification:", err);
  }
}

/**
 * Hook to listen for notifications emitted from other parts of the app
 */
export function useNotificationBroadcast(onNotification: (notification: NotificationPayload) => void) {
  // Subscribe to notification broadcasts
  const channel = supabase.channel("notifications");
  
  channel.on(
    "broadcast",
    { event: "notification" },
    (payload) => {
      console.log("📢 Notification received:", payload.payload);
      onNotification(payload.payload);
    }
  ).subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
