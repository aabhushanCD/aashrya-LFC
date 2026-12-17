import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Briefcase, CalendarDays, ClipboardList, Trash2 } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { applicationService } from "@/features/applications/services/applicationService";
import { formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Application } from "@/features/applications/types/application";

function MyApplicationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const applicationsQuery = useQuery({
    queryKey: ["my-applications"],
    queryFn: applicationService.mine,
  });

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await applicationService.remove(withdrawTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["my-applications"] });
      toast.success("Application withdrawn.");
      setWithdrawTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not withdraw the application."));
    } finally {
      setWithdrawing(false);
    }
  };

  if (applicationsQuery.isLoading) return <LoadingState label="Loading your applications..." />;
  if (applicationsQuery.isError) {
    return <ErrorState message={getErrorMessage(applicationsQuery.error, "Applications could not be loaded.")} onRetry={applicationsQuery.refetch} />;
  }

  const applications = applicationsQuery.data || [];
  const filtered = statusFilter === "all" ? applications : applications.filter((application) => application.status === statusFilter);

  return (
    <div>
      <PageHeader
        eyebrow="Caretaker"
        title="My applications"
        description="Follow the status of every role you've applied to."
        actions={<Link to="/caretaker/jobs" className="btn-primary"><Briefcase size={17} /> Find more jobs</Link>}
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {["all", "pending", "accepted", "rejected"].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold capitalize transition ${
              statusFilter === status
                ? "bg-blue-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {status === "all" ? "All" : status} ({status === "all" ? applications.length : applications.filter((a) => a.status === status).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={applications.length ? `No ${statusFilter} applications` : "You haven't applied to any roles yet"}
          description={
            applications.length
              ? "Choose another status filter to see your other applications."
              : "Browse open care roles and send your first application. It only takes a minute."
          }
          action={<Link to="/caretaker/jobs" className="btn-primary"><Briefcase size={16} /> Find jobs</Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((application) => (
            <article key={application.id} className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{application.vacancy_title}</h2>
                    <StatusBadge status={application.status} />
                  </div>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarDays size={13} /> Applied {formatDate(application.applied_at)}
                  </p>
                </div>

                {application.status === "pending" && (
                  <button type="button" className="btn-secondary shrink-0 text-rose-600 hover:bg-rose-50" onClick={() => setWithdrawTarget(application)}>
                    <Trash2 size={15} /> Withdraw
                  </button>
                )}
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your message</p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {application.message || "No message was included."}
                </p>
              </div>

              {application.status === "accepted" && (
                <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                  You've been accepted for this role. The careseeker can now contact you using the details in your profile.
                </p>
              )}
              {application.status === "rejected" && (
                <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  This role has been filled or the application was declined. Keep browsing for other open roles.
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(withdrawTarget)}
        onClose={() => !withdrawing && setWithdrawTarget(null)}
        title="Withdraw this application?"
        description={withdrawTarget ? `Your application for "${withdrawTarget.vacancy_title}" will be removed.` : ""}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setWithdrawTarget(null)} disabled={withdrawing}>
              Keep application
            </button>
            <button type="button" className="btn-danger" onClick={handleWithdraw} disabled={withdrawing}>
              {withdrawing ? "Withdrawing..." : "Withdraw application"}
            </button>
          </>
        }
      />
    </div>
  );
}

export default MyApplicationsPage;
