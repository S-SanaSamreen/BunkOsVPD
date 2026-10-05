import * as React from "react";
import { useNotifications } from "../hooks/useNotifications";
import { NotificationFilterBar } from "./NotificationFilterBar";
import { NotificationList } from "./NotificationList";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export function NotificationCenter() {
  const {
    filter,
    handleFilter,
    notifications,
    loading,
    error,
    stations,
    isDealer,
    markAsRead,
    markAllAsRead
  } = useNotifications();

  const unreadCount = React.useMemo(() => 
    notifications.filter(n => n.status === "UNREAD").length, 
  [notifications]);

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Notifications</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <NotificationFilterBar
        filter={filter}
        onFilterChange={handleFilter}
        stations={stations}
        isDealer={isDealer}
        onMarkAllRead={markAllAsRead}
        unreadCount={unreadCount}
      />
      
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-card animate-pulse rounded-lg border border-border" />)}
        </div>
      ) : (
        <NotificationList 
          notifications={notifications} 
          stations={stations}
          onMarkAsRead={markAsRead}
        />
      )}
    </div>
  );
}
