import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Share2,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { useAuth } from "@/features/auth/context/AuthContext";
import { profileService } from "@/features/profile/services/profileService";
import ProfileReviewsSection from "@/features/reviews/components/ProfileReviewsSection";
import { formatCurrency, formatDate, roleLabel, roleHome } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

interface InfoTileProps {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}

function InfoTile({ icon: IconComponent, label, children }: InfoTileProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <IconComponent size={15} /> {label}
      </div>
      <div className="mt-2 text-sm font-medium text-slate-800">{children}</div>
    </div>
  );
}

function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const profileQuery = useQuery({
    queryKey: ["user-profile", userId],
    queryFn: () => profileService.byId(userId ?? ""),
    enabled: Boolean(userId),
  });

  const copyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Profile link copied.");
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  if (profileQuery.isLoading) return <LoadingState label="Loading profile..." />;
  if (profileQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(profileQuery.error, "This profile could not be loaded.")}
        onRetry={profileQuery.refetch}
      />
    );
  }

  const account = profileQuery.data;
  if (!account) {
    return <ErrorState message="Profile data is unavailable." onRetry={profileQuery.refetch} />;
  }
  const professional = account.profile;
  const isOwn = account.is_own_profile || user?.id === account.user_id;
  const location = account.location || professional?.location || null;
  const isCaretaker = account.role === "caretaker";
  const isVerified = professional?.verification_status === "verified";
  const certifications = (professional?.certifications || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const editTarget = isCaretaker ? "/caretaker/profile" : `${roleHome(account.role)}/profile`;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow={isOwn ? "My profile" : "User profile"}
        title={isOwn ? "How others see you" : `${account.name}'s profile`}
        description={
          isOwn
            ? "This is the profile careseekers or caretakers see when they view you."
            : "Review background, experience, and location before deciding to connect."
        }
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
              <ArrowLeft size={16} /> Back
            </button>
            <button type="button" className="btn-secondary" onClick={copyProfileLink}>
              <Share2 size={16} /> Share
            </button>
            {isOwn && (
              <Link to={editTarget} className="btn-primary">
                <Pencil size={16} /> Edit {isCaretaker ? "profile" : "account"}
              </Link>
            )}
          </>
        }
      />

      <section className="card overflow-hidden">
        <div className="h-24 bg-linear-to-r from-blue-600 via-indigo-600 to-violet-600" />
        <div className="relative px-5 pb-6 sm:px-7">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="rounded-2xl border-4 border-white bg-white shadow-sm">
                <Avatar name={account.name} size="lg" src={account.avatar_url} className="h-20 w-20 rounded-xl text-2xl" />
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900">{account.name}</h2>
                  <StatusBadge status={account.role} label={roleLabel(account.role)} />
                  {isCaretaker && <StatusBadge status={professional?.verification_status || "pending"} />}
                  {isOwn && <StatusBadge status="active" label="This is you" />}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                  {location?.address && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={15} /> {location.address}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={15} /> Member since {formatDate(account.joined_at)}
                  </span>
                </div>
              </div>
            </div>

            {isCaretaker && isVerified && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700">
                <BadgeCheck size={17} /> Verified caretaker
              </div>
            )}
          </div>
        </div>
      </section>

      {account.role === "careseeker" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Vacancies posted" value={account.stats?.vacancies_posted ?? 0} icon={Briefcase} tone="blue" />
          <StatCard label="Open vacancies" value={account.stats?.open_vacancies ?? 0} icon={Briefcase} tone="emerald" />
          <StatCard label="Applications received" value={account.stats?.applications_received ?? 0} icon={Users} tone="violet" />
        </div>
      )}

      {account.role === "caretaker" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Experience" value={`${professional?.experience_years ?? 0} yrs`} icon={Award} tone="blue" />
          <StatCard label="Hourly rate" value={formatCurrency(professional?.hourly_rate)} hint="Base rate" icon={Wallet} tone="emerald" />
          <StatCard
            label="Rating"
            value={Number(professional?.avg_rating || 0).toFixed(1)}
            hint={`${professional?.rating_count || 0} review${professional?.rating_count === 1 ? "" : "s"}`}
            icon={Star}
            tone="amber"
          />
          <StatCard label="Applications" value={account.stats?.applications_submitted ?? 0} hint={`${account.stats?.applications_accepted ?? 0} accepted`} icon={CheckCircle2} tone="violet" />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
        <div className="space-y-6">
          {isCaretaker ? (
            <>
              <section className="card p-6">
                <h2 className="font-semibold text-slate-900">About</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {professional?.bio || "This caretaker has not added a bio yet."}
                </p>
              </section>

              <section className="card p-6">
                <h2 className="font-semibold text-slate-900">Experience & qualifications</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <InfoTile icon={Award} label="Experience">
                    {professional?.experience_years ?? 0} year{professional?.experience_years === 1 ? "" : "s"}
                  </InfoTile>
                  <InfoTile icon={Wallet} label="Hourly rate">
                    {formatCurrency(professional?.hourly_rate)}
                  </InfoTile>
                  <InfoTile icon={BadgeCheck} label="Verification">
                    <StatusBadge status={professional?.verification_status || "pending"} />
                  </InfoTile>
                  <InfoTile icon={MapPin} label="Service area">
                    {location?.address || "Not provided"}
                  </InfoTile>
                </div>

                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Certifications</p>
                  {certifications.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {certifications.map((item, index) => (
                        <span key={`${item}-${index}`} className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No certifications listed yet.</p>
                  )}
                </div>
              </section>
            </>
          ) : (
            <section className="card p-6">
              <h2 className="font-semibold text-slate-900">About this careseeker</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {isOwn
                  ? "This is your public careseeker profile. Caretakers can see your name, location, and the vacancies you have posted."
                  : "This careseeker posts care vacancies on Aashrya. Review their open roles and apply to the ones that fit your experience."}
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <InfoTile icon={MapPin} label="Location">
                  {location?.address || "Not provided"}
                </InfoTile>
                <InfoTile icon={CalendarDays} label="Member since">
                  {formatDate(account.joined_at)}
                </InfoTile>
              </div>
              {!isOwn && (
                <Link to={roleHome(user?.role)} className="btn-secondary mt-5">
                  <Briefcase size={16} /> Browse your {user?.role === "caretaker" ? "jobs" : "dashboard"}
                </Link>
              )}
            </section>
          )}

          <ProfileReviewsSection userId={account.user_id} />
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Contact</h2>
            {account.email || account.phone ? (
              <div className="mt-4 space-y-4 text-sm">
                {account.email && (
                  <a href={`mailto:${account.email}`} className="flex items-start gap-3 text-slate-700 hover:text-blue-700">
                    <Mail size={17} className="mt-0.5 shrink-0 text-slate-400" />
                    <span className="break-all">{account.email}</span>
                  </a>
                )}
                {account.phone && (
                  <a href={`tel:${account.phone}`} className="flex items-start gap-3 text-slate-700 hover:text-blue-700">
                    <Phone size={17} className="mt-0.5 shrink-0 text-slate-400" />
                    <span>{account.phone}</span>
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                Contact details are kept private until you connect through an application.
              </p>
            )}
          </section>

          {isCaretaker && (
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Trust & safety</h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li className="flex gap-2.5">
                  <BadgeCheck size={18} className={isVerified ? "shrink-0 text-emerald-500" : "shrink-0 text-slate-300"} />
                  {isVerified ? "Identity documents approved by admin" : "Document verification is not complete"}
                </li>
                <li className="flex gap-2.5">
                  <Star size={18} className="shrink-0 text-amber-500" />
                  {professional?.rating_count
                    ? `${professional.rating_count} completed review${professional.rating_count === 1 ? "" : "s"}`
                    : "No reviews yet"}
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 size={18} className="shrink-0 text-blue-500" />
                  {account.stats?.applications_accepted || 0} accepted application{account.stats?.applications_accepted === 1 ? "" : "s"}
                </li>
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

export default UserProfilePage;
