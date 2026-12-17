import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Mail, MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import {
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import AvatarUpload from "@/features/profile/components/AvatarUpload";
import ChangePasswordSection from "@/features/account/components/ChangePasswordSection";
import { profileService } from "@/features/profile/services/profileService";
import { locationService } from "@/features/location/services/locationService";
import LocationForm from "@/features/location/components/LocationForm";
import { getErrorMessage } from "@/shared/utils/errors";
import { roleLabel } from "@/shared/utils/format";
import type { LocationPayload } from "@/features/location/types/location";

function AccountPage() {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const accountQuery = useQuery({ queryKey: ["account-me"], queryFn: profileService.me });
  const account = accountQuery.data;

  const handleSaveLocation = async (payload: LocationPayload) => {
    setSaving(true);
    try {
      await locationService.save(payload);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account-me"] }),
        queryClient.invalidateQueries({ queryKey: ["user-profile", String(account?.user_id)] }),
      ]);
      toast.success("Location updated.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save your location."));
    } finally {
      setSaving(false);
    }
  };

  if (accountQuery.isLoading) return <LoadingState label="Loading account..." />;
  if (accountQuery.isError) {
    return <ErrorState message={getErrorMessage(accountQuery.error, "Account could not be loaded.")} onRetry={accountQuery.refetch} />;
  }
  if (!account) {
    return <ErrorState message="Account data is unavailable." onRetry={accountQuery.refetch} />;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Account"
        title="Account settings"
        description="Your basic account details and saved location."
        actions={
          <Link to={`/users/${account.user_id}`} className="btn-secondary">
            <UserRound size={16} /> View my public profile
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card p-6">
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-900">{account.name}</h2>
              <p className="text-sm text-slate-500">{roleLabel(account.role)}</p>
            </div>
          </div>
          <div className="mt-4">
            <AvatarUpload name={account.name} avatarUrl={account.avatar_url} />
          </div>

          <dl className="mt-6 space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <Phone size={16} className="text-slate-400" />
              <dt className="w-16 shrink-0 text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-800">{account.phone}</dd>
            </div>
            <div className="flex items-center gap-3">
              <Mail size={16} className="text-slate-400" />
              <dt className="w-16 shrink-0 text-slate-500">Email</dt>
              <dd className="truncate font-medium text-slate-800">{account.email}</dd>
            </div>
            <div className="flex items-center gap-3">
              <Mail size={16} className="text-slate-400" />
              <dt className="w-16 shrink-0 text-slate-500">Email status</dt>
              <dd>
                <StatusBadge
                  status={account.email_verified === false ? "pending" : "verified"}
                  label={account.email_verified === false ? "Unverified" : "Verified"}
                />
              </dd>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck size={16} className="text-slate-400" />
              <dt className="w-16 shrink-0 text-slate-500">Account</dt>
              <dd><StatusBadge status={account.status} /></dd>
            </div>
            <div className="flex items-center gap-3">
              <UserRound size={16} className="text-slate-400" />
              <dt className="w-16 shrink-0 text-slate-500">Role</dt>
              <dd className="font-medium capitalize text-slate-800">{account.role}</dd>
            </div>
          </dl>
        </section>

        <section className="card p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <MapPin size={19} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Your location</h2>
              <p className="mt-1 text-sm text-slate-500">
                Used for distance-based caretaker search when available.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <LocationForm
              key={`${account.profile?.location?.address || "empty"}-${account.profile?.location?.latitude ?? ""}-${account.profile?.location?.longitude ?? ""}`}
              initialLocation={account.profile?.location || {}}
              onSave={handleSaveLocation}
              saving={saving}
              idPrefix="account"
            />
          </div>
        </section>
      </div>

      <div className="mt-6">
        <ChangePasswordSection />
      </div>
    </div>
  );
}

export default AccountPage;
