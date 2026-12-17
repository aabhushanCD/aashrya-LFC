import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  MapPin,
  Send,
  UserRound,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { applicationService } from "@/features/applications/services/applicationService";
import { profileService } from "@/features/profile/services/profileService";
import { formatCurrency, formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

function VacancyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const vacancyQuery = useQuery({
    queryKey: ["vacancy", id],
    queryFn: () => vacancyService.get(id ?? ""),
    enabled: Boolean(id),
  });
  const applicationsQuery = useQuery({
    queryKey: ["my-applications"],
    queryFn: applicationService.mine,
  });
  const posterId = vacancyQuery.data?.posted_by;
  const posterQuery = useQuery({
    queryKey: ["user-profile", posterId],
    queryFn: () => profileService.byId(posterId ?? ""),
    enabled: Boolean(posterId),
  });

  if (vacancyQuery.isLoading || applicationsQuery.isLoading) {
    return <LoadingState label="Loading job details..." />;
  }
  if (vacancyQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(vacancyQuery.error, "This vacancy could not be loaded.")}
        onRetry={vacancyQuery.refetch}
      />
    );
  }
  if (!vacancyQuery.data) {
    return <ErrorState message="Vacancy data is unavailable." onRetry={vacancyQuery.refetch} />;
  }

  const vacancy = vacancyQuery.data;
  const application = (applicationsQuery.data || []).find((item) => item.vacancy === vacancy.id);
  const poster = posterQuery.data;

  const handleApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await applicationService.apply(vacancy.id, message.trim());
      await queryClient.invalidateQueries({ queryKey: ["my-applications"] });
      toast.success("Application sent.");
      setApplyOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not submit your application."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Job details"
        title={vacancy.title}
        description={`Posted by ${vacancy.posted_by_name || "a careseeker"} · ${formatDate(vacancy.created_at)}`}
        actions={
          <button type="button" className="btn-secondary" onClick={() => navigate("/caretaker/jobs")}>
            <ArrowLeft size={16} /> All jobs
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_0.5fr]">
        <div className="space-y-6">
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
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Monthly salary</p>
                <p className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Wallet size={16} className="text-slate-400" /> {formatCurrency(vacancy.salary)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Work type</p>
                <p className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold capitalize text-slate-800">
                  <Clock size={16} className="text-slate-400" /> {vacancy.work_type}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="font-semibold text-slate-900">About this role</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {vacancy.description}
              </p>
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
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Posted by</h2>
            <Link
              to={`/users/${vacancy.posted_by}`}
              className="mt-4 flex items-center gap-3 rounded-xl transition hover:bg-slate-50"
            >
              <Avatar name={poster?.name || vacancy.posted_by_name} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 hover:text-blue-700">
                  {poster?.name || vacancy.posted_by_name || "Careseeker"}
                </p>
                <p className="text-xs text-slate-500">Careseeker · View profile</p>
              </div>
            </Link>

            {poster?.location?.address && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin size={14} /> {poster.location.address}
              </p>
            )}
            {poster?.stats && (
              <p className="mt-2 text-xs text-slate-500">
                {poster.stats.vacancies_posted} vacancies posted · {poster.stats.open_vacancies} open
              </p>
            )}

            <Link to={`/users/${vacancy.posted_by}`} className="btn-secondary mt-4 w-full">
              <UserRound size={16} /> View careseeker profile
            </Link>
          </section>

          <section className="card p-5">
            {application ? (
              <div>
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 size={18} />
                  <p className="font-semibold">You have applied</p>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
                  <span className="text-slate-600">Application status</span>
                  <StatusBadge status={application.status} />
                </div>
                <Link to="/caretaker/applications" className="btn-secondary mt-4 w-full">
                  View my applications
                </Link>
              </div>
            ) : vacancy.status === "open" ? (
              <div>
                <h2 className="font-semibold text-slate-900">Interested in this role?</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  Send a short application. The careseeker will see your profile summary and contact details.
                </p>
                <button type="button" className="btn-primary mt-4 w-full" onClick={() => { setApplyOpen(true); setMessage(""); }}>
                  <Send size={16} /> Apply for this role
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
                <Briefcase size={16} /> This vacancy is no longer accepting applications.
              </div>
            )}
          </section>
        </aside>
      </div>

      <Modal
        open={applyOpen}
        onClose={() => !submitting && setApplyOpen(false)}
        title="Apply for this role"
        description={`${vacancy.title} · ${vacancy.location}`}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setApplyOpen(false)} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" form="detail-apply-form" className="btn-primary" disabled={submitting}>
              <Send size={16} /> {submitting ? "Sending..." : "Send application"}
            </button>
          </>
        }
      >
        <form id="detail-apply-form" onSubmit={handleApply}>
          <Field
            label="Short message to the careseeker"
            htmlFor="detail-application-message"
            hint="Optional. Mention relevant experience and availability."
          >
            <textarea
              id="detail-application-message"
              rows={4}
              className="textarea"
              placeholder="Hello, I have experience caring for..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

export default VacancyDetailPage;
