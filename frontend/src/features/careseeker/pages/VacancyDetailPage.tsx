import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Check,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { applicationService } from "@/features/applications/services/applicationService";
import AgreementFormModal from "@/features/agreements/components/AgreementFormModal";
import { formatCurrency, formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Application } from "@/features/applications/types/application";

interface RejectDecision {
  application: Application;
}

function VacancyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [decision, setDecision] = useState<RejectDecision | null>(null);
  const [agreementTarget, setAgreementTarget] = useState<Application | null>(null);
  const [processing, setProcessing] = useState(false);

  const vacancyQuery = useQuery({
    queryKey: ["vacancy", id],
    queryFn: () => vacancyService.get(id ?? ""),
    enabled: Boolean(id),
  });
  const applicationsQuery = useQuery({
    queryKey: ["careseeker-applications"],
    queryFn: () => applicationService.forMyVacancies(),
  });

  const applications = useMemo(
    () => (applicationsQuery.data || []).filter((application) => String(application.vacancy) === String(id)),
    [applicationsQuery.data, id],
  );

  if (vacancyQuery.isLoading || applicationsQuery.isLoading) {
    return <LoadingState label="Loading vacancy details..." />;
  }
  if (vacancyQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(vacancyQuery.error, "This vacancy could not be loaded.")}
        onRetry={vacancyQuery.refetch}
      />
    );
  }

  const vacancy = vacancyQuery.data;
  if (!vacancy) {
    return <ErrorState message="Vacancy data is unavailable." onRetry={vacancyQuery.refetch} />;
  }
  const pending = applications.filter((application) => application.status === "pending");
  const accepted = applications.filter((application) => application.status === "accepted");
  const rejected = applications.filter((application) => application.status === "rejected");
  const isOpen = vacancy.status === "open";

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["vacancy", id] }),
      queryClient.invalidateQueries({ queryKey: ["my-vacancies"] }),
      queryClient.invalidateQueries({ queryKey: ["careseeker-applications"] }),
    ]);

  const toggleStatus = async () => {
    setStatusSaving(true);
    try {
      const nextStatus = isOpen ? "closed" : "open";
      await vacancyService.update(id ?? "", { status: nextStatus });
      await refresh();
      toast.success(nextStatus === "open" ? "Vacancy reopened." : "Vacancy closed to new applications.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the vacancy status."));
    } finally {
      setStatusSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await vacancyService.remove(id ?? "");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-vacancies"] }),
        queryClient.invalidateQueries({ queryKey: ["careseeker-applications"] }),
      ]);
      toast.success("Vacancy deleted.");
      navigate("/careseeker/vacancies", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the vacancy."));
    } finally {
      setDeleting(false);
    }
  };

  const openDecision = (type: "accept" | "reject", application: Application) => {
    if (type === "accept") setAgreementTarget(application);
    else setDecision({ application });
  };

  const handleReject = async () => {
    if (!decision) return;
    setProcessing(true);
    try {
      await applicationService.reject(decision.application.id);
      toast.success("Application declined.");
      await refresh();
      setDecision(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the application."));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Careseeker · Vacancy details"
        title={vacancy.title}
        description={`Posted ${formatDate(vacancy.created_at)} · ${vacancy.location}`}
        actions={
          <>
            <Link to="/careseeker/vacancies" className="btn-secondary">
              <ArrowLeft size={16} /> All vacancies
            </Link>
            <Link to={`/careseeker/vacancies/${vacancy.id}/edit`} className="btn-secondary">
              <Pencil size={16} /> Edit
            </Link>
            <button type="button" className="btn-primary" onClick={toggleStatus} disabled={statusSaving}>
              <Briefcase size={16} /> {statusSaving ? "Saving..." : isOpen ? "Close vacancy" : "Reopen vacancy"}
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total applicants" value={applications.length} icon={Users} tone="blue" />
        <StatCard label="Pending review" value={pending.length} icon={Clock} tone="amber" />
        <StatCard label="Accepted" value={accepted.length} icon={Check} tone="emerald" />
        <StatCard label="Declined" value={rejected.length} icon={X} tone="rose" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_0.5fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={vacancy.status} />
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
              {vacancy.work_type}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Location</p>
              <p className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                <MapPin size={16} className="text-slate-400" /> {vacancy.location}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Salary</p>
              <p className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Wallet size={16} className="text-slate-400" /> {formatCurrency(vacancy.salary)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Posted</p>
              <p className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                <CalendarDays size={16} className="text-slate-400" /> {formatDate(vacancy.created_at)}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="font-semibold text-slate-900">Role description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{vacancy.description}</p>
          </div>

          {vacancy.requirements?.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="font-semibold text-slate-900">Requirements</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {vacancy.requirements.map((item, index) => (
                  <span key={`${item}-${index}`} className="rounded-lg bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Vacancy actions</h2>
            <div className="mt-4 space-y-2">
              <Link to={`/careseeker/applicants?vacancy=${vacancy.id}`} className="btn-primary w-full">
                <Users size={16} /> Manage all applicants
              </Link>
              <Link to={`/careseeker/vacancies/${vacancy.id}/edit`} className="btn-secondary w-full">
                <Pencil size={16} /> Edit vacancy
              </Link>
              <button
                type="button"
                className="btn-ghost w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 size={16} /> Delete vacancy
              </button>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Visibility</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              {isOpen
                ? "This vacancy is open. Caretakers can find it in Find jobs and submit applications."
                : "This vacancy is closed. It remains visible in your account, but caretakers cannot apply."}
            </p>
          </section>
        </aside>
      </div>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Applicants for this vacancy</h2>
            <p className="mt-1 text-sm text-slate-500">
              Review each caretaker, open their full profile, or make a decision here.
            </p>
          </div>
          {applications.length > 0 && (
            <Link to={`/careseeker/applicants?vacancy=${vacancy.id}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              Open in Applicants
            </Link>
          )}
        </div>

        {applications.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No applicants yet"
            description={
              isOpen
                ? "Your vacancy is live. Applications from caretakers will appear here."
                : "Reopen the vacancy to start accepting new applications."
            }
          />
        ) : (
          <div className="space-y-4">
            {applications.map((application) => {
              const details = application.caretaker_details;
              return (
                <article key={application.id} className="card p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 gap-4">
                      <Link to={`/users/${application.caretaker}`} aria-label={`View ${application.caretaker_name}'s profile`}>
                        <Avatar name={application.caretaker_name} size="md" className="transition hover:opacity-90" />
                      </Link>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/users/${application.caretaker}`}
                            className="font-semibold text-slate-900 hover:text-blue-700"
                          >
                            {application.caretaker_name}
                          </Link>
                          <StatusBadge status={application.status} />
                          <span className="text-xs text-slate-500">Applied {formatDate(application.applied_at)}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          {application.caretaker_email && (
                            <a href={`mailto:${application.caretaker_email}`} className="inline-flex items-center gap-1.5 hover:text-blue-700">
                              <Mail size={13} /> {application.caretaker_email}
                            </a>
                          )}
                          {application.caretaker_phone && (
                            <a href={`tel:${application.caretaker_phone}`} className="inline-flex items-center gap-1.5 hover:text-blue-700">
                              <Phone size={13} /> {application.caretaker_phone}
                            </a>
                          )}
                        </div>
                        {details && (
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span>{details.experience_years || 0} yrs experience</span>
                            <span>{formatCurrency(details.hourly_rate)}/hr</span>
                            <span>Rating {Number(details.avg_rating || 0).toFixed(1)} ({details.rating_count || 0})</span>
                            {details.location && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {details.location}</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                      <Link to={`/users/${application.caretaker}`} className="btn-secondary h-9 px-3 text-xs">
                        <UserRound size={15} /> View profile
                      </Link>
                      {application.status === "pending" && (
                        <>
                          <button type="button" className="btn-success h-9 px-3 text-xs" onClick={() => openDecision("accept", application)}>
                            <Check size={15} /> Accept
                          </button>
                          <button
                            type="button"
                            className="btn-secondary h-9 px-3 text-xs text-rose-600 hover:bg-rose-50"
                            onClick={() => openDecision("reject", application)}
                          >
                            <X size={15} /> Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {application.message && (
                    <p className="mt-4 whitespace-pre-line rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
                      {application.message}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Delete this vacancy?"
        description={`"${vacancy.title}" and all ${applications.length} application${applications.length === 1 ? "" : "s"} will be permanently removed.`}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Keep vacancy
            </button>
            <button type="button" className="btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete vacancy"}
            </button>
          </>
        }
      />

      <Modal
        open={Boolean(decision)}
        onClose={() => !processing && setDecision(null)}
        title="Decline this application?"
        description={decision ? `${decision.application.caretaker_name} will be declined for "${vacancy.title}".` : ""}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setDecision(null)} disabled={processing}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={handleReject} disabled={processing}>
              {processing ? "Declining..." : "Decline application"}
            </button>
          </>
        }
      />

      {agreementTarget && (
        <AgreementFormModal
          application={agreementTarget}
          onClose={() => setAgreementTarget(null)}
          onCreated={(agreementId: string) => navigate(`/careseeker/agreements/${agreementId}`)}
        />
      )}
    </div>
  );
}

export default VacancyDetailPage;
