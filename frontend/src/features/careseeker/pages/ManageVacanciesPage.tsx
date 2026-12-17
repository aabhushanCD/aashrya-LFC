import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Briefcase, MapPin, Pencil, PlusCircle, Trash2, Users, Wallet } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { applicationService } from "@/features/applications/services/applicationService";
import { formatCurrency, formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Vacancy } from "@/features/vacancies/types/vacancy";

function ManageVacanciesPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<Vacancy | null>(null);
  const [deleting, setDeleting] = useState(false);

  const vacanciesQuery = useQuery({
    queryKey: ["my-vacancies"],
    queryFn: vacancyService.list,
  });
  const applicationsQuery = useQuery({
    queryKey: ["careseeker-applications"],
    queryFn: () => applicationService.forMyVacancies(),
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await vacancyService.remove(deleteTarget.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-vacancies"] }),
        queryClient.invalidateQueries({ queryKey: ["careseeker-applications"] }),
      ]);
      toast.success("Vacancy deleted.");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the vacancy."));
    } finally {
      setDeleting(false);
    }
  };

  if (vacanciesQuery.isLoading || applicationsQuery.isLoading) {
    return <LoadingState label="Loading your vacancies..." />;
  }
  if (vacanciesQuery.isError) {
    return <ErrorState message={getErrorMessage(vacanciesQuery.error, "Vacancies could not be loaded.")} onRetry={vacanciesQuery.refetch} />;
  }

  const vacancies = vacanciesQuery.data || [];
  const applications = applicationsQuery.data || [];
  const filtered = statusFilter === "all" ? vacancies : vacancies.filter((vacancy) => vacancy.status === statusFilter);

  return (
    <div>
      <PageHeader
        eyebrow="Careseeker"
        title="My vacancies"
        description="Review, update, or close the roles you have published."
        actions={
          <Link to="/careseeker/post-create" className="btn-primary">
            <PlusCircle size={17} /> Post a vacancy
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {["all", "open", "closed"].map((status) => (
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
            {status === "all" ? "All vacancies" : status} ({status === "all" ? vacancies.length : vacancies.filter((v) => v.status === status).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={vacancies.length ? `No ${statusFilter} vacancies` : "No vacancies yet"}
          description={
            vacancies.length
              ? "Try another filter to see your other vacancies."
              : "Post your first care vacancy to start receiving applications from caretakers."
          }
          action={
            !vacancies.length ? (
              <Link to="/careseeker/post-create" className="btn-primary">
                <PlusCircle size={16} /> Post a vacancy
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filtered.map((vacancy) => {
            const applicantCount = applications.filter((application) => application.vacancy === vacancy.id).length;
            return (
              <article key={vacancy.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      to={`/careseeker/vacancies/${vacancy.id}`}
                      className="text-lg font-semibold text-slate-900 hover:text-blue-700"
                    >
                      {vacancy.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">Posted {formatDate(vacancy.created_at)}</p>
                  </div>
                  <StatusBadge status={vacancy.status} />
                </div>

                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{vacancy.description}</p>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-slate-400" /> {vacancy.location}</span>
                  <span className="inline-flex items-center gap-1.5"><Wallet size={15} className="text-slate-400" /> {formatCurrency(vacancy.salary)}/mo</span>
                  <span className="capitalize">{vacancy.work_type}</span>
                </div>

                {vacancy.requirements?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {vacancy.requirements.slice(0, 4).map((item, index) => (
                      <span key={`${item}-${index}`} className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
                        {item}
                      </span>
                    ))}
                    {vacancy.requirements.length > 4 && (
                      <span className="px-1 py-1 text-xs text-slate-500">+{vacancy.requirements.length - 4} more</span>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <Link to={`/careseeker/applicants?vacancy=${vacancy.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700">
                    <Users size={16} /> {applicantCount} applicant{applicantCount === 1 ? "" : "s"}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/careseeker/vacancies/${vacancy.id}`} className="btn-secondary h-9 px-3">
                      View details
                    </Link>
                    <Link to={`/careseeker/vacancies/${vacancy.id}/edit`} className="btn-secondary h-9 px-3">
                      <Pencil size={15} /> Edit
                    </Link>
                    <button
                      type="button"
                      className="btn-ghost h-9 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => setDeleteTarget(vacancy)}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete this vacancy?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and its applications will be permanently removed. This cannot be undone.`
            : ""
        }
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep vacancy
            </button>
            <button type="button" className="btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete vacancy"}
            </button>
          </>
        }
      />
    </div>
  );
}

export default ManageVacanciesPage;
