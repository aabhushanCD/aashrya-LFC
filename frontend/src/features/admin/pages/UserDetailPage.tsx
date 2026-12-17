import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  Star,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { adminService } from "@/features/admin/services/adminService";
import { formatCurrency, formatDate, roleLabel } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

interface DetailRowProps {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}

function DetailRow({ icon: IconComponent, label, children }: DetailRowProps) {
  return (
    <div className="flex items-start gap-3">
      <IconComponent size={17} className="mt-0.5 shrink-0 text-slate-400" />
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
        <div className="mt-1 text-sm text-slate-800">{children}</div>
      </div>
    </div>
  );
}

function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const userQuery = useQuery({
    queryKey: ["admin-user", id],
    queryFn: () => adminService.user(id ?? ""),
    enabled: Boolean(id),
  });

  if (userQuery.isLoading) return <LoadingState label="Loading user profile..." />;
  if (userQuery.isError) {
    return <ErrorState message={getErrorMessage(userQuery.error, "This user could not be loaded.")} onRetry={userQuery.refetch} />;
  }
  if (!userQuery.data) {
    return <ErrorState message="User data is unavailable." onRetry={userQuery.refetch} />;
  }

  const { user, profile } = userQuery.data;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="User profile"
        title="Account details"
        description="Review the account, professional profile, and verification state."
        actions={<Link to="/admin/manage-user" className="btn-secondary"><ArrowLeft size={16} /> All users</Link>}
      />

      <section className="card p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={user.name} size="lg" />
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-bold text-slate-900">{user.name}</h2>
              <p className="mt-0.5 text-sm text-slate-500">User #{user.id}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusBadge status={user.role} label={roleLabel(user.role)} />
                <StatusBadge status={user.status} />
                {user.is_verified && <StatusBadge status="verified" label="Verified" />}
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <p className="text-xs text-slate-500">Joined</p>
            <p className="mt-0.5 font-semibold text-slate-800">{formatDate(user.joined_at)}</p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h3 className="font-semibold text-slate-900">Contact & account</h3>
          <div className="mt-5 space-y-5">
            <DetailRow icon={Mail} label="Email"><a href={`mailto:${user.email}`} className="hover:text-blue-700">{user.email}</a></DetailRow>
            <DetailRow icon={Phone} label="Phone"><a href={`tel:${user.phone}`} className="hover:text-blue-700">{user.phone}</a></DetailRow>
            <DetailRow icon={CalendarDays} label="Account flags">
              Active: {user.is_active ? "Yes" : "No"} · Verified account: {user.is_verified ? "Yes" : "No"}
            </DetailRow>
          </div>
        </section>

        <section className="card p-6">
          <h3 className="font-semibold text-slate-900">Professional profile</h3>
          {!profile ? (
            <p className="mt-4 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">
              This user has not created a caretaker profile yet.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              <DetailRow icon={BadgeCheck} label="Verification">
                <StatusBadge status={profile.verification_status || "pending"} />
              </DetailRow>
              <div className="grid grid-cols-2 gap-4">
                <DetailRow icon={Briefcase} label="Experience">{profile.experience_years || 0} years</DetailRow>
                <DetailRow icon={Wallet} label="Hourly rate">{formatCurrency(profile.hourly_rate)}</DetailRow>
                <DetailRow icon={Star} label="Rating">
                  {Number(profile.avg_rating || 0).toFixed(1)} ({profile.rating_count || 0} reviews)
                </DetailRow>
                <DetailRow icon={MapPin} label="Location">
                  {profile.location?.address || "Not provided"}
                </DetailRow>
              </div>
              <DetailRow icon={BadgeCheck} label="Certifications">
                {profile.certifications || "None listed"}
              </DetailRow>
              <DetailRow icon={Briefcase} label="About">
                <span className="whitespace-pre-line leading-relaxed">{profile.bio || "No bio provided."}</span>
              </DetailRow>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default UserDetailPage;
