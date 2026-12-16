const statusStyles = {
  open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  accepted: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  verified_pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  active: "bg-blue-50 text-blue-700 ring-blue-600/20",
  completed: "bg-blue-50 text-blue-700 ring-blue-600/20",
  under_review: "bg-blue-50 text-blue-700 ring-blue-600/20",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-rose-50 text-rose-700 ring-rose-600/20",
  closed: "bg-slate-100 text-slate-600 ring-slate-500/20",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-500/20",
  suspended: "bg-rose-50 text-rose-700 ring-rose-600/20",
  inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

export function StatusBadge({ status, label }) {
  const key = String(status || "").toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        statusStyles[key] || "bg-slate-100 text-slate-600 ring-slate-500/20"
      }`}
    >
      {label || (status ? key.replace(/_/g, " ") : "Unknown")}
    </span>
  );
}
