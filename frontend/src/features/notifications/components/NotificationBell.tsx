import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { notificationService } from "@/features/notifications/services/notificationService";

function NotificationBell() {
  const unreadQuery = useQuery({
    queryKey: ["notifications-unread-count"],
    queryFn: notificationService.unreadCount,
    refetchInterval: 30_000,
  });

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
