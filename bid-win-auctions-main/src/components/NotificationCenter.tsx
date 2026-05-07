import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, Clock, Trophy, TrendingUp } from "lucide-react";
import { Button } from "./ui/button";
import { NotificationData } from "@/hooks/useAuctionNotifications";
import { Link } from "react-router-dom";

interface NotificationCenterProps {
  notifications: NotificationData[];
  onRemove: (id: string) => void;
  onMarkAsRead: (id: string) => void;
}

const getNotificationIcon = (type: NotificationData["type"]) => {
  switch (type) {
    case "auction_live":
      return <Zap className="h-5 w-5 text-accent" />;
    case "auction_upcoming":
      return <Clock className="h-5 w-5 text-blue-500" />;
    case "auction_won":
      return <Trophy className="h-5 w-5 text-yellow-500" />;
    case "new_bid":
      return <TrendingUp className="h-5 w-5 text-red-500" />;
    default:
      return <Zap className="h-5 w-5" />;
  }
};

const getNotificationBgColor = (type: NotificationData["type"]) => {
  switch (type) {
    case "auction_live":
      return "bg-accent/10 border-accent/20";
    case "auction_upcoming":
      return "bg-blue-500/10 border-blue-500/20";
    case "auction_won":
      return "bg-yellow-500/10 border-yellow-500/20";
    case "new_bid":
      return "bg-red-500/10 border-red-500/20";
    default:
      return "bg-card/50 border-border";
  }
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  onRemove,
  onMarkAsRead,
}) => {
  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-20 right-4 z-50 max-w-sm space-y-2">
      <AnimatePresence>
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 100, y: -20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 100, y: -20 }}
            transition={{ duration: 0.3 }}
            className={`rounded-lg border p-4 shadow-lg ${getNotificationBgColor(notification.type)}`}
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                {getNotificationIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground text-sm">
                  {notification.title}
                </h3>
                <p className="text-muted-foreground text-sm mt-1">
                  {notification.message}
                </p>
                {notification.auctionId && (
                  <Link to={`/auction/${notification.auctionId}`}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2 h-auto p-0 text-xs"
                      onClick={() => onMarkAsRead(notification.id)}
                    >
                      View Auction →
                    </Button>
                  </Link>
                )}
              </div>
              <button
                onClick={() => onRemove(notification.id)}
                className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default NotificationCenter;
