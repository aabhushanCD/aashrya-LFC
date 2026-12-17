import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, PlusCircle, Users, UserCheck, ArrowRight, ChevronRight, MapPin, Wallet } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
  Avatar,
} from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { applicationService } from "@/features/applications/services/applicationService";
import { formatCurrency, formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

function CareSeekerDashboard() {
  const vacanciesQuery = useQuery({
    queryKey: ["my-vacancies"],
    queryFn: vacancyService.list,
  });
  const applicationsQuery = useQuery({
    queryKey: ["careseeker-applications"],
    queryFn: () => applicationService.forMyVacancies(),
  });

  if (vacanciesQuery.isLoading || applicationsQuery.isLoading) {
    return <LoadingState label="Loading your dashboard..." />;
  }

  if (vacanciesQuery.isError || applicationsQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(vacanciesQuery.error || applicationsQuery.error, "Your dashboard could not be loaded.")}
        onRetry={() => {
          vacanciesQuery.refetch();
          applicationsQuery.refetch();
        }}
      />
    );
  }

  const vacancies = vacanciesQuery.data || [];
  const applications = applicationsQuery.data || [];
  const openVacancies = vacancies.filter((vacancy) => vacancy.status === "open");
  const pendingApplications = applications.filter((application) => application.status === "pending");
  const acceptedApplications = applications.filter((application) => application.status === "accepted");

  return (
    <div>
      <PageHeader
        eyebrow="Careseeker dashboard"
        title="Your care vacancies at a glance"
        description="Publish a care need, follow new applicants, and build your care team."
        actions={
          <Link to="/careseeker/post-create" className="btn-primary">
            <PlusCircle size={17} /> Post a vacancy
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total vacancies" value={vacancies.length} hint="All roles you've posted" icon={Briefcase} tone="blue" />
        <StatCard label="Open vacancies" value={openVacancies.length} hint="Accepting applications" icon={Briefcase} tone="emerald" />
        <StatCard label="New applicants" value={pendingApplications.length} hint="Waiting for your review" icon={Users} tone="amber" />
        <StatCard label="Accepted" value={acceptedApplications.length} hint="Caretakers selected" icon={UserCheck} tone="violet" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Recent vacancies</h2>
              <p className="mt-0.5 text-sm text-slate-500">Latest roles you have published.</p>
            </div>
            <Link to="/careseeker/vacancies" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700">
              View all <ArrowRight size={15} />
            </Link>
          </div>

          {vacancies.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Briefcase}
                title="You haven't posted a vacancy yet"
                description="Create your first care vacancy so caretakers can find and apply to it."
                action={
                  <Link to="/careseeker/post-create" className="btn-primary">
                    <PlusCircle size={16} /> Post a vacancy
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {vacancies.slice(0, 5).map((vacancy) => {
                const count = applications.filter((application) => application.vacancy === vacancy.id).length;
                return (
                  <Link
                    key={vacancy.id}
                    to={`/careseeker/vacancies/${vacancy.id}`}
                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold text-slate-900">{vacancy.title}</p>
                        <StatusBadge status={vacancy.status} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><MapPin size={13} /> {vacancy.location}</span>
                        <span className="inline-flex items-center gap-1"><Wallet size={13} /> {formatCurrency(vacancy.salary)}/mo</span>
                        <span>Posted {formatDate(vacancy.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-sm text-slate-600">
                      <Users size={15} className="text-slate-400" />
                      <span className="font-semibold text-slate-800">{count}</span> applicant{count === 1 ? "" : "s"}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Latest applicants</h2>
              <p className="mt-0.5 text-sm text-slate-500">People interested in your roles.</p>
            </div>
            <Link to="/careseeker/applicants" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              Review
            </Link>
          </div>

          {applications.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Users className="mx-auto text-slate-300" size={28} />
              <p className="mt-3 text-sm font-medium text-slate-700">No applicants yet</p>
              <p className="mt-1 text-xs text-slate-500">New applications will appear here as soon as caretakers apply.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {applications.slice(0, 5).map((application) => (
                <Link
                  key={application.id}
                  to={`/users/${application.caretaker}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <Avatar name={application.caretaker_name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{application.caretaker_name}</p>
                      <StatusBadge status={application.status} />
                    </div>
                    <p className="truncate text-xs text-slate-500">{application.vacancy_title}</p>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default CareSeekerDashboard;
