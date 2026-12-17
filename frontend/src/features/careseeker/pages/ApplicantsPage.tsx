import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  BadgeCheck,
  Briefcase,
  Check,
  Mail,
  MapPin,
  Phone,
  Star,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { applicationService } from "@/features/applications/services/applicationService";
import AgreementFormModal from "@/features/agreements/components/AgreementFormModal";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { formatCurrency, formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Application } from "@/features/applications/types/application";

interface RejectDecision {
  application: Application;
}

function ApplicantsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [vacancyFilter, setVacancyFilter] = useState(searchParams.get("vacancy") || "all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [decision, setDecision] = useState<RejectDecision | null>(null);
  const [agreementTarget, setAgreementTarget] = useState<Application | null>(null);
  const [processing, setProcessing] = useState(false);

  const vacanciesQuery = useQuery({ queryKey: ["my-vacancies"], queryFn: vacancyService.list });
  const applicationsQuery = useQuery({
    queryKey: ["careseeker-applications"],
    queryFn: () => applicationService.forMyVacancies(),
  });

  const filtered = useMemo(() => {
    return (applicationsQuery.data || []).filter((application) => {
      const matchesVacancy = vacancyFilter === "all" || String(application.vacancy) === String(vacancyFilter);
      const matchesStatus = statusFilter === "all" || application.status === statusFilter;
      return matchesVacancy && matchesStatus;
    });
  }, [applicationsQuery.data, vacancyFilter, statusFilter]);

  const openDecision = (type: "accept" | "reject", application: Application) => {
    if (type === "accept") {
      setAgreementTarget(application);
    } else {
      setDecision({ application });
    }
  };

  const handleReject = async () => {
    if (!decision) return;
    setProcessing(true);
    try {
      await applicationService.reject(decision.application.id);
      toast.success("Application declined.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["careseeker-applications"] }),
        queryClient.invalidateQueries({ queryKey: ["my-vacancies"] }),
      ]);
      setDecision(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the application."));
    } finally {
      setProcessing(false);
    }
  };

  if (vacanciesQuery.isLoading || applicationsQuery.isLoading) {
    return <LoadingState label="Loading applicants..." />;
  }
  if (vacanciesQuery.isError || applicationsQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(vacanciesQuery.error || applicationsQuery.error, "Applicants could not be loaded.")}
        onRetry={() => {
          vacanciesQuery.refetch();
          applicationsQuery.refetch();
        }}
      />
    );
  }

  const applications = applicationsQuery.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Careseeker"
        title="Applicants"
        description="Compare caretakers who applied to your vacancies and accept the best match."
      />

      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="vacancy-filter" className="label">Vacancy</label>
          <select
            id="vacancy-filter"
            className="select"
            value={vacancyFilter}
            onChange={(event) => setVacancyFilter(event.target.value)}
          >
            <option value="all">All vacancies ({applications.length})</option>
            {(vacanciesQuery.data || []).map((vacancy) => (
              <option key={vacancy.id} value={vacancy.id}>{vacancy.title}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          {["all", "pending", "accepted", "rejected"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`h-11 rounded-xl px-3.5 text-sm font-semibold capitalize transition ${
                statusFilter === status
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={applications.length ? "No applicants match these filters" : "No applications yet"}
          description={
            applications.length
              ? "Try selecting another vacancy or status."
              : "Once caretakers apply to your vacancies, you'll be able to review them here."
          }
          action={
            !applications.length && !(vacanciesQuery.data || []).length ? (
              <Link to="/careseeker/post-create" className="btn-primary">
                <Briefcase size={16} /> Post a vacancy
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((application) => {
            const details = application.caretaker_details;
            return (
              <article key={application.id} className="card p-5">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 gap-4">
                    <Link to={`/users/${application.caretaker}`} aria-label={`View ${application.caretaker_name}'s profile`}>
                      <Avatar name={application.caretaker_name} size="lg" className="transition hover:opacity-90" />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/users/${application.caretaker}`}
                          className="text-lg font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {application.caretaker_name}
                        </Link>
                        <StatusBadge status={application.status} />
                      </div>
                      <Link
                        to={`/careseeker/vacancies/${application.vacancy}`}
                        className="mt-1 inline-block text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline"
                      >
                        {application.vacancy_title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">Applied {formatDate(application.applied_at)}</p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
                        {application.caretaker_email && (
                          <a href={`mailto:${application.caretaker_email}`} className="inline-flex items-center gap-1.5 hover:text-blue-700">
                            <Mail size={14} /> {application.caretaker_email}
                          </a>
                        )}
                        {application.caretaker_phone && (
                          <a href={`tel:${application.caretaker_phone}`} className="inline-flex items-center gap-1.5 hover:text-blue-700">
                            <Phone size={14} /> {application.caretaker_phone}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                    {application.status === "accepted" && (
                      <Link to="/careseeker/agreements" className="btn-secondary">
                        View agreements
                      </Link>
                    )}
                    <Link to={`/users/${application.caretaker}`} className="btn-secondary">
                      <UserRound size={16} /> View profile
                    </Link>
                    {application.status === "pending" && (
                      <>
                        <button type="button" className="btn-success" onClick={() => openDecision("accept", application)}>
                          <Check size={16} /> Accept
                        </button>
                        <button type="button" className="btn-secondary text-rose-600 hover:bg-rose-50" onClick={() => openDecision("reject", application)}>
                          <X size={16} /> Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-[1fr_1.2fr]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Message</p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {application.message || "No message was included with this application."}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Caretaker profile</p>
                    {details ? (
                      <>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
                          <span>{details.experience_years || 0} year{details.experience_years === 1 ? "" : "s"} experience</span>
                          <span className="inline-flex items-center gap-1.5"><Star size={14} className="fill-amber-400 text-amber-400" /> {Number(details.avg_rating || 0).toFixed(1)} ({details.rating_count || 0})</span>
                          <span>{formatCurrency(details.hourly_rate)}/hr</span>
                          <span className="inline-flex items-center gap-1.5">
                            <BadgeCheck size={14} className={details.verification_status === "verified" ? "text-emerald-500" : "text-slate-400"} />
                            <span className="capitalize">{details.verification_status || "pending"}</span>
                          </span>
                        </div>
                        {details.location && (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} /> {details.location}</p>
                        )}
                        {details.certifications && (
                          <p className="mt-2 text-xs text-slate-600"><span className="font-semibold text-slate-700">Certifications:</span> {details.certifications}</p>
                        )}
                        {details.bio && <p className="mt-2 text-sm leading-relaxed text-slate-600">{details.bio}</p>}
                      </>
                    ) : (
                      <p className="mt-2 text-sm text-slate-500">This caretaker has not completed a profile yet.</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(decision)}
        onClose={() => !processing && setDecision(null)}
        title="Decline this application?"
        description={decision ? `${decision.application.caretaker_name} will be declined for "${decision.application.vacancy_title}".` : ""}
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

export default ApplicantsPage;
