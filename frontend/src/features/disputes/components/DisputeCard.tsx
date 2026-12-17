import { Link } from "react-router-dom";
import { Briefcase, CalendarDays, ChevronRight, Flag, UserRound } from "lucide-react";
import { StatusBadge } from "@/shared/components/ui";
import { formatDate, formatDateTime } from "@/shared/utils/format";
import type { Dispute, DisputePriority } from "@/features/disputes/types/dispute";

const priorityStyles: Record<string, string> = {
  high: "bg-rose-50 text-rose-700 ring-rose-600/20",
  medium: "bg-amber-50 text-amber-700 ring-amber-600/20",
  low: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

interface PriorityBadgeProps {
  priority: DisputePriority | string;
  label?: string;
}

export function PriorityBadge({ priority, label }: PriorityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        priorityStyles[priority] || priorityStyles.low
      }`}
    >
      {label || priority}
    </span>
  );
}

interface DisputeCardProps {
  dispute: Dispute;
}

function DisputeCard({ dispute }: DisputeCardProps) {
  return (
    <Link
      to={`/disputes/${dispute.dispute_id}`}
      className="card block p-5 transition hover:border-blue-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={dispute.status} label={dispute.status_label} />
            <PriorityBadge priority={dispute.priority} label={dispute.priority_label} />
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {dispute.category_label}
            </span>
          </div>
          <h2 className="mt-3 truncate text-lg font-semibold text-slate-900">{dispute.vacancy_title}</h2>
        </div>
        <ChevronRight size={18} className="mt-1 shrink-0 text-slate-400" />
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{dispute.issue_description}</p>

      <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:grid-cols-2">
        <span className="inline-flex items-center gap-1.5">
          <UserRound size={14} /> Raised by <span className="font-semibold text-slate-700">{dispute.opened_by_name || "Unknown"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Briefcase size={14} /> {dispute.caretaker_name} ↔ {dispute.careseeker_name}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={14} /> Opened {formatDate(dispute.created_at)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Flag size={14} /> Updated {formatDateTime(dispute.updated_at)}
        </span>
      </div>
    </Link>
  );
}

export default DisputeCard;
