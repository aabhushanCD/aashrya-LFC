import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  UserCheck,
  UserX,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { adminService } from "@/features/admin/services/adminService";
import { formatCurrency, formatDate, roleLabel } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { AdminUserAction } from "@/features/admin/types/admin";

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

interface PendingAction {
  action: AdminUserAction;
  title: string;
  description: string;
  confirmLabel: string;
  tone: "danger" | "primary";
}

const ACTION_SUCCESS: Record<AdminUserAction, string> = {
  suspend: "User account suspended.",
  reactivate: "User account reactivated.",
  verify: "User marked as verified.",
  unverify: "User verification removed.",
};

function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [processing, setProcessing] = useState(false);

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

  const runAction = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    try {
      await adminService.updateUserAction(user.id, pendingAction.action);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-user", id ?? ""] }),
        queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
      ]);
      toast.success(ACTION_SUCCESS[pendingAction.action]);
      setPendingAction(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update this account."));
    } finally {
      setProcessing(false);
    }
  };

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
            <Avatar name={user.name} size="lg" src={user.avatar_url} />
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

      <section className="card mt-6 p-6">
        <h3 className="font-semibold text-slate-900">Administration actions</h3>
        <p className="mt-1 text-sm text-slate-500">
          Verification and account status changes are recorded in the admin action log.
        </p>
        {user.role === "admin" ? (
          <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
            Admin accounts cannot be suspended or verified from this page.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {user.status === "suspended" ? (
              <button
                type="button"
                className="btn-success"
                onClick={() =>
                  setPendingAction({
                    action: "reactivate",
                    title: "Reactivate this account?",
                    description: `${user.name} will be able to sign in and use the platform again.`,
                    confirmLabel: "Reactivate account",
                    tone: "primary",
                  })
                }
              >
                <UserCheck size={16} /> Reactivate account
              </button>
            ) : (
              <button
                type="button"
                className="btn-secondary text-rose-600 hover:bg-rose-50"
                onClick={() =>
                  setPendingAction({
                    action: "suspend",
                    title: "Suspend this account?",
                    description: `${user.name} will be signed out and unable to access the platform until reactivated.`,
                    confirmLabel: "Suspend account",
                    tone: "danger",
                  })
                }
              >
                <UserX size={16} /> Suspend account
              </button>
            )}

            {user.is_verified ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setPendingAction({
                    action: "unverify",
                    title: "Remove verification?",
                    description: `${user.name} will no longer be marked as a verified user.`,
                    confirmLabel: "Remove verification",
                    tone: "danger",
                  })
                }
              >
                <ShieldCheck size={16} /> Remove verification
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  setPendingAction({
                    action: "verify",
                    title: "Mark this user as verified?",
                    description: `${user.name} will be marked as a verified user${
                      profile ? " and their caretaker profile will show as verified" : ""
                    }.`,
                    confirmLabel: "Mark as verified",
                    tone: "primary",
                  })
                }
              >
                <UserCheck size={16} /> Mark as verified
              </button>
            )}
          </div>
        )}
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

      <Modal
        open={Boolean(pendingAction)}
        onClose={() => !processing && setPendingAction(null)}
        title={pendingAction?.title || ""}
        description={pendingAction?.description || ""}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPendingAction(null)}
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="button"
              className={pendingAction?.tone === "danger" ? "btn-danger" : "btn-primary"}
              onClick={runAction}
              disabled={processing}
            >
              {processing ? "Updating..." : pendingAction?.confirmLabel}
            </button>
          </>
        }
      />
    </div>
  );
}

export default UserDetailPage;
