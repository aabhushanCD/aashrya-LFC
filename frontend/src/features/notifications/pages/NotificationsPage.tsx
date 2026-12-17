import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Bell, CheckCheck } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/shared/components/ui";
import { notificationService } from "@/features/notifications/services/notificationService";
import { formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

function NotificationsPage() {
  const queryClient = useQueryClient();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationService.list(),
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
    ]);

  const handleMarkRead = async (notificationId: string) => {
    setProcessingId(notificationId);
    try {
      await notificationService.markRead(notificationId);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not mark the notification as read."));
    } finally {
      setProcessingId(null);
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      await refresh();
      toast.success("All notifications marked as read.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update your notifications."));
    } finally {
      setMarkingAll(false);
    }
  };

  if (notificationsQuery.isLoading) {
    return <LoadingState label="Loading notifications..." />;
  }
  if (notificationsQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(notificationsQuery.error, "Notifications could not be loaded.")}
        onRetry={notificationsQuery.refetch}
      />
    );
  }

  const notifications = notificationsQuery.data || [];
  const unreadCount = notifications.filter((item) => !item.is_read).length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="Stay up to date with applications, agreements, reviews, and disputes."
        actions={
          unreadCount > 0 ? (
            <button type="button" className="btn-secondary" onClick={handleMarkAll} disabled={markingAll}>
              <CheckCheck size={16} /> {markingAll ? "Marking..." : "Mark all as read"}
            </button>
          ) : null
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates about your applications, agreements, and disputes will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article
              key={notification.notification_id}
              className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                notification.is_read ? "bg-white" : "border-blue-200 bg-blue-50/40"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    notification.is_read ? "bg-slate-200" : "bg-blue-600"
                  }`}
                />
                <div>
                  <p className={`text-sm leading-relaxed ${notification.is_read ? "text-slate-600" : "font-medium text-slate-900"}`}>
                    {notification.message}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{formatDateTime(notification.created_at)}</p>
                </div>
              </div>
              {!notification.is_read && (
                <button
                  type="button"
                  className="btn-secondary h-9 shrink-0 px-3 text-xs"
                  onClick={() => handleMarkRead(notification.notification_id)}
                  disabled={processingId === notification.notification_id}
                >
                  {processingId === notification.notification_id ? "Marking..." : "Mark as read"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
