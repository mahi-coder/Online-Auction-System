import { ReactNode } from "react";
import { useAuctionNotifications } from "@/hooks/useAuctionNotifications";
import { NotificationCenter } from "./NotificationCenter";

interface AppNotificationWrapperProps {
  children: ReactNode;
}

export const AppNotificationWrapper: React.FC<AppNotificationWrapperProps> = ({
  children,
}) => {
  const {
    notifications,
    removeNotification,
    markAsRead,
  } = useAuctionNotifications();

  return (
    <>
      <NotificationCenter
        notifications={notifications}
        onRemove={removeNotification}
        onMarkAsRead={markAsRead}
      />
      {children}
    </>
  );
};

export default AppNotificationWrapper;
