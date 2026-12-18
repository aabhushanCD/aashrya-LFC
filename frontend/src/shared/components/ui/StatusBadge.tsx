const statusStyles: Record<string, string> = {
  open: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  pending: "bg-amber-500/10 text-amber-700 ring-amber-600/20 dark:text-amber-400",
  accepted: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  approved: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  verified: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  verified_pending: "bg-amber-500/10 text-amber-700 ring-amber-600/20 dark:text-amber-400",
  active: "bg-primary/10 text-primary ring-primary/20",
  awaiting_payment: "bg-amber-500/10 text-amber-700 ring-amber-600/20 dark:text-amber-400",
  completed: "bg-primary/10 text-primary ring-primary/20",
  completion_requested: "bg-violet-500/10 text-violet-700 ring-violet-600/20 dark:text-violet-400",
  under_review: "bg-primary/10 text-primary ring-primary/20",
  resolved: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  rejected: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
  closed: "bg-muted text-muted-foreground ring-border",
  cancelled: "bg-muted text-muted-foreground ring-border",
  terminated: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
  held: "bg-primary/10 text-primary ring-primary/20",
  released: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  refunded: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
  disputed: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
  failed: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
  initiated: "bg-muted text-muted-foreground ring-border",
  requested: "bg-amber-500/10 text-amber-700 ring-amber-600/20 dark:text-amber-400",
  processing: "bg-primary/10 text-primary ring-primary/20",
  paid: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  suspended: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
  inactive: "bg-muted text-muted-foreground ring-border",
};

interface StatusBadgeProps {
  status?: string | null;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const key = String(status || "").toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        statusStyles[key] || "bg-muted text-muted-foreground ring-border"
      }`}
    >
      {label || (status ? key.replace(/_/g, " ") : "Unknown")}
    </span>
  );
}
