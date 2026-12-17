import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Send,
  Wallet,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Field,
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

function FindJobsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [workType, setWorkType] = useState("all");
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [applyTarget, setApplyTarget] = useState<Vacancy | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const vacanciesQuery = useQuery({ queryKey: ["vacancies"], queryFn: vacancyService.list });
  const applicationsQuery = useQuery({ queryKey: ["my-applications"], queryFn: applicationService.mine });

  const applicationByVacancy = useMemo(() => {
    const map = new Map();
    for (const application of applicationsQuery.data || []) {
      map.set(application.vacancy, application);
    }
    return map;
  }, [applicationsQuery.data]);

  const locations = useMemo(
    () => [...new Set((vacanciesQuery.data || []).map((vacancy) => vacancy.location).filter(Boolean))].sort(),
    [vacanciesQuery.data],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (vacanciesQuery.data || []).filter((vacancy) => {
      const matchesSearch =
        !term ||
        vacancy.title.toLowerCase().includes(term) ||
        vacancy.description.toLowerCase().includes(term) ||
        (vacancy.posted_by_name || "").toLowerCase().includes(term);
      const matchesLocation = locationFilter === "all" || vacancy.location === locationFilter;
      const matchesType = workType === "all" || vacancy.work_type === workType;
      const matchesOpen = !onlyOpen || vacancy.status === "open";
      return matchesSearch && matchesLocation && matchesType && matchesOpen;
    });
  }, [vacanciesQuery.data, search, locationFilter, workType, onlyOpen]);

  const openApply = (vacancy: Vacancy) => {
    setApplyTarget(vacancy);
    setMessage("");
  };

  const handleApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!applyTarget) return;
    setSubmitting(true);
    try {
      await applicationService.apply(applyTarget.id, message.trim());
      await queryClient.invalidateQueries({ queryKey: ["my-applications"] });
      toast.success(`Application sent for "${applyTarget.title}".`);
      setApplyTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not submit your application."));
    } finally {
      setSubmitting(false);
    }
  };

  if (vacanciesQuery.isLoading || applicationsQuery.isLoading) {
    return <LoadingState label="Loading open roles..." />;
  }
  if (vacanciesQuery.isError || applicationsQuery.isError) {
    return (
      <ErrorState
        message="Jobs could not be loaded right now."
        onRetry={() => {
          vacanciesQuery.refetch();
          applicationsQuery.refetch();
        }}
      />
    );
  }

  const workTypes = [...new Set((vacanciesQuery.data || []).map((vacancy) => vacancy.work_type).filter(Boolean))];

  return (
    <div>
      <PageHeader
        eyebrow="Caretaker"
        title="Find care jobs"
        description="Browse open roles, check the details, and apply with a short introduction."
      />

      <div className="card mb-6 p-4">
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search job title, description, or careseeker"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search jobs"
            />
          </div>
          <select className="select" value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)} aria-label="Filter by location">
            <option value="all">All locations</option>
            {locations.map((location) => <option key={location} value={location}>{location}</option>)}
          </select>
          <select className="select" value={workType} onChange={(event) => setWorkType(event.target.value)} aria-label="Filter by work type">
            <option value="all">All work types</option>
            {workTypes.map((type) => <option key={type} value={type} className="capitalize">{type}</option>)}
          </select>
          <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={onlyOpen} onChange={(event) => setOnlyOpen(event.target.checked)} />
            Open only
          </label>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between text-sm text-slate-500">
        <span><span className="font-semibold text-slate-800">{filtered.length}</span> role{filtered.length === 1 ? "" : "s"} found</span>
        <span>{applicationsQuery.data?.length || 0} application{applicationsQuery.data?.length === 1 ? "" : "s"} submitted</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No roles match your filters"
          description="Try clearing the search or switching location and work type filters."
          action={
            <button type="button" className="btn-secondary" onClick={() => { setSearch(""); setLocationFilter("all"); setWorkType("all"); setOnlyOpen(false); }}>
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((vacancy) => {
            const application = applicationByVacancy.get(vacancy.id);
            return (
              <article key={vacancy.id} className="card p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{vacancy.title}</h2>
                      <StatusBadge status={vacancy.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-slate-400" /> {vacancy.location}</span>
                      <span className="inline-flex items-center gap-1.5"><Wallet size={15} className="text-slate-400" /> {formatCurrency(vacancy.salary)}/mo</span>
                      <span className="inline-flex items-center gap-1.5 capitalize"><Clock size={15} className="text-slate-400" /> {vacancy.work_type}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    {application ? (
                      <div className="flex flex-col items-start gap-1.5 sm:items-end">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                          <CheckCircle2 size={16} /> Applied
                        </span>
                        <StatusBadge status={application.status} />
                      </div>
                    ) : vacancy.status === "open" ? (
                      <button type="button" className="btn-primary w-full sm:w-auto" onClick={() => openApply(vacancy)}>
                        <Send size={16} /> Apply now
                      </button>
                    ) : (
                      <span className="text-sm font-medium text-slate-400">Not accepting applications</span>
                    )}
                    <Link to={`/caretaker/jobs/${vacancy.id}`} className="btn-secondary h-9 w-full px-3 text-xs sm:w-auto">
                      View details
                    </Link>
                  </div>
                </div>

                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">{vacancy.description}</p>

                {vacancy.requirements?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {vacancy.requirements.map((item, index) => (
                      <span key={`${item}-${index}`} className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
                        {item}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span>
                    Posted by{" "}
                    <Link to={`/users/${vacancy.posted_by}`} className="font-semibold text-slate-700 hover:text-blue-700">
                      {vacancy.posted_by_name || "Careseeker"}
                    </Link>
                  </span>
                  <span>Posted {formatDate(vacancy.created_at)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(applyTarget)}
        onClose={() => !submitting && setApplyTarget(null)}
        title="Apply for this role"
        description={applyTarget ? `${applyTarget.title} · ${applyTarget.location || ""}` : ""}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setApplyTarget(null)} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" form="apply-form" className="btn-primary" disabled={submitting}>
              <Send size={16} /> {submitting ? "Sending..." : "Send application"}
            </button>
          </>
        }
      >
        <form id="apply-form" onSubmit={handleApply}>
          <Field
            label="Short message to the careseeker"
            htmlFor="application-message"
            hint="Optional. Mention your relevant experience and availability."
          >
            <textarea
              id="application-message"
              rows={4}
              className="textarea"
              placeholder="Hello, I have 3 years of experience caring for elderly family members..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

export default FindJobsPage;
