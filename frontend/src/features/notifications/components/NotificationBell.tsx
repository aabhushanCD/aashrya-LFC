import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { notificationService } from "@/features/notifications/services/notificationService";
import { API_BASE } from "@/shared/services/apiEndpoints";

function NotificationBell() {
  const queryClient = useQueryClient();
  const unreadQuery = useQuery({
    queryKey: ["notifications-unread-count"],
    queryFn: notificationService.unreadCount,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource(`${API_BASE}notifications/stream/`, {
      withCredentials: true,
    });
    const handleUnread = (event: Event) => {
      const message = event as MessageEvent;
      try {
        const data = JSON.parse(message.data) as { count?: number };
        if (typeof data.count === "number") {
          queryClient.setQueryData(["notifications-unread-count"], data.count);
        }
      } catch {
        // Ignore malformed events; polling remains as a fallback.
      }
    };
    source.addEventListener("unread", handleUnread);
    return () => {
      source.removeEventListener("unread", handleUnread);
      source.close();
    };
  }, [queryClient]);

  const count = unreadQuery.data ?? 0;

  return (
    <Link
      to="/notifications"
      className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
      aria-label={count > 0 ? `${count} unread notifications` : "Notifications"}
    >
      <Bell size={18} />
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export default NotificationBell;
