import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, Clock, Trophy, TrendingUp, CheckCheck, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { NotificationData } from "@/hooks/useAuctionNotifications";
import { Link } from "react-router-dom";
import { ScrollArea } from "./ui/scroll-area";

interface NotificationPanelProps {
  isOpen: boolean;
  notifications: NotificationData[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
}

const getNotificationIcon = (type: NotificationData["type"]) => {
  switch (type) {
    case "auction_live":
      return <Zap className="h-4 w-4 text-accent" />;
    case "auction_upcoming":
      return <Clock className="h-4 w-4 text-blue-500" />;
    case "auction_won":
      return <Trophy className="h-4 w-4 text-yellow-500" />;
    case "new_bid":
      return <TrendingUp className="h-4 w-4 text-red-500" />;
    default:
      return <Zap className="h-4 w-4" />;
  }
};

export const NotificationPanel: React.FC<NotificationPanelProps> = ({
  isOpen,
  notifications,
  onClose,
  onRemove,
  onMarkAsRead,
  onClearAll,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50"
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute top-16 right-4 z-50 w-96 bg-card rounded-lg border border-border shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Notifications</h2>
              <button
                onClick={onClose}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="p-3 bg-muted rounded-full mb-3">
                  <Zap className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No notifications yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  You'll see updates about auctions here
                </p>
              </div>
            ) : (
              <>
                <ScrollArea className="h-96 w-full">
                  <div className="space-y-1 p-2">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm text-foreground">
                            {notification.title}
                          </h4>
                          <p className="text-sm text-muted-foreground truncate">
                            {notification.message}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            {notification.auctionId && (
                              <Link
                                to={`/auction/${notification.auctionId}`}
                                onClick={onClose}
                              >
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-auto py-0 text-xs"
                                >
                                  View
                                </Button>
                              </Link>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {new Date(notification.timestamp).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => onRemove(notification.id)}
                          className="flex-shrink-0 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {/* Footer */}
                <div className="flex items-center justify-between p-4 border-t border-border">
                  <button
                    onClick={onClearAll}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                    Clear all
                  </button>
                  <span className="text-xs text-muted-foreground">
                    {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default NotificationPanel;
