import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  MapPin,
  Search,
  UserRound,
  Wallet,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { applicationService } from "@/features/applications/services/applicationService";
import { profileService } from "@/features/profile/services/profileService";
import { formatCurrency, formatDate } from "@/shared/utils/format";
import type { UserDocument } from "@/features/documents/types/document";
import type { AccountProfile } from "@/features/profile/types/profile";

function calculateCompleteness(account: AccountProfile | undefined, documents: UserDocument[]): number {
  const profile = account?.profile;
  const checks = [
    Boolean(account?.name && account?.phone && account?.email),
    Boolean(profile?.hourly_rate && Number(profile.hourly_rate) > 0),
    Boolean(profile?.experience_years !== null && profile?.experience_years !== undefined),
    Boolean(profile?.bio),
    Boolean(profile?.location),
    documents.some((document) => document.status === "approved"),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function CaretakerDashboardPage() {
  const vacanciesQuery = useQuery({ queryKey: ["vacancies"], queryFn: vacancyService.list });
  const applicationsQuery = useQuery({ queryKey: ["my-applications"], queryFn: applicationService.mine });
  const profileQuery = useQuery({ queryKey: ["account-me"], queryFn: profileService.me });
  const documentsQuery = useQuery({ queryKey: ["my-documents"], queryFn: profileService.documents });

  if ([vacanciesQuery, applicationsQuery, profileQuery, documentsQuery].some((query) => query.isLoading)) {
    return <LoadingState label="Loading your dashboard..." />;
  }

  const failed = [vacanciesQuery, applicationsQuery, profileQuery, documentsQuery].find((query) => query.isError);
  if (failed) {
    return (
      <ErrorState
        message="Some of your dashboard data could not be loaded."
        onRetry={() => {
          vacanciesQuery.refetch();
          applicationsQuery.refetch();
          profileQuery.refetch();
          documentsQuery.refetch();
        }}
      />
    );
  }

  const vacancies = vacanciesQuery.data || [];
  const applications = applicationsQuery.data || [];
  const account = profileQuery.data;
  if (!account) {
    return <ErrorState message="Profile data is unavailable." onRetry={profileQuery.refetch} />;
  }
  const documents = documentsQuery.data || [];
  const openVacancies = vacancies.filter((vacancy) => vacancy.status === "open");
  const appliedIds = new Set(applications.map((application) => application.vacancy));
  const recommended = openVacancies.filter((vacancy) => !appliedIds.has(vacancy.id)).slice(0, 4);
  const acceptedCount = applications.filter((application) => application.status === "accepted").length;
  const completeness = calculateCompleteness(account, documents);
  const approvedDocuments = documents.filter((document) => document.status === "approved").length;

  return (
    <div>
      <PageHeader
        eyebrow="Caretaker dashboard"
        title={`Good to see you, ${account.name.split(" ")[0]}`}
        description="Find your next care role, keep track of applications, and build a trusted profile."
        actions={
          <Link to="/caretaker/jobs" className="btn-primary">
            <Search size={17} /> Find jobs
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open roles" value={openVacancies.length} hint="Available across all careseekers" icon={Briefcase} tone="blue" />
        <StatCard label="My applications" value={applications.length} hint={`${applications.filter((a) => a.status === "pending").length} awaiting review`} icon={ClipboardList} tone="amber" />
        <StatCard label="Accepted" value={acceptedCount} hint="Careseekers who chose you" icon={CheckCircle2} tone="emerald" />
        <StatCard label="Verified documents" value={approvedDocuments} hint={`${documents.length} uploaded in total`} icon={FileCheck2} tone="violet" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Recommended for you</h2>
              <p className="mt-0.5 text-sm text-slate-500">Open roles you haven't applied to yet.</p>
            </div>
            <Link to="/caretaker/jobs" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700">
              Browse all <ArrowRight size={15} />
            </Link>
          </div>

          {recommended.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Briefcase}
                title={openVacancies.length ? "You've applied to every open role" : "No open roles right now"}
                description={
                  openVacancies.length
                    ? "Check your applications for updates, or come back when new roles are posted."
                    : "New care vacancies will appear here as soon as careseekers publish them."
                }
                action={<Link to="/caretaker/applications" className="btn-secondary">View my applications</Link>}
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recommended.map((vacancy) => (
                <Link
                  key={vacancy.id}
                  to="/caretaker/jobs"
                  className="flex flex-col gap-2 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{vacancy.title}</p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><MapPin size={13} /> {vacancy.location}</span>
                      <span className="inline-flex items-center gap-1"><Wallet size={13} /> {formatCurrency(vacancy.salary)}/mo</span>
                      <span className="capitalize">{vacancy.work_type}</span>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">Posted {formatDate(vacancy.created_at)}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">Profile strength</h2>
                <p className="mt-0.5 text-sm text-slate-500">Complete profiles build trust.</p>
              </div>
              <span className="text-2xl font-bold text-blue-600">{completeness}%</span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${completeness}%` }} />
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                {account.profile?.location ? <CheckCircle2 size={16} className="text-emerald-500" /> : <MapPin size={16} className="text-slate-300" />}
                Location added
              </li>
              <li className="flex items-center gap-2">
                {approvedDocuments ? <CheckCircle2 size={16} className="text-emerald-500" /> : <FileCheck2 size={16} className="text-slate-300" />}
                Document verified
              </li>
              <li className="flex items-center gap-2">
                {account.profile?.bio ? <CheckCircle2 size={16} className="text-emerald-500" /> : <UserRound size={16} className="text-slate-300" />}
                Bio and experience completed
              </li>
            </ul>
            <Link to="/caretaker/profile" className="btn-secondary mt-5 w-full">Update profile</Link>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Recent applications</h2>
              <Link to="/caretaker/applications" className="text-sm font-semibold text-blue-600 hover:text-blue-700">View all</Link>
            </div>
            {applications.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <ClipboardList className="mx-auto text-slate-300" size={26} />
                <p className="mt-2 text-sm font-medium text-slate-700">No applications yet</p>
                <Link to="/caretaker/jobs" className="mt-3 inline-flex text-sm font-semibold text-blue-600">Find a role</Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {applications.slice(0, 4).map((application) => (
                  <div key={application.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{application.vacancy_title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Applied {formatDate(application.applied_at)}</p>
                    </div>
                    <StatusBadge status={application.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default CaretakerDashboardPage;
