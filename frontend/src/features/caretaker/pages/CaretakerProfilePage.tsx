import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  BadgeCheck,
  Clock,
  FileCheck2,
  FileText,
  MapPin,
  Plus,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import {
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { profileService } from "@/features/profile/services/profileService";
import AvatarUpload from "@/features/profile/components/AvatarUpload";
import AppearanceSettingsCard from "@/features/settings/components/AppearanceSettingsCard";
import { locationService } from "@/features/location/services/locationService";
import LocationForm from "@/features/location/components/LocationForm";
import { getErrorMessage } from "@/shared/utils/errors";
import type { DocumentType, UserDocument } from "@/features/documents/types/document";
import type { LocationPayload } from "@/features/location/types/location";
import type { AvailabilitySlot, DayOfWeek } from "@/features/profile/types/profile";
import type { NumericValue } from "@/shared/types/api";

const DAYS: Array<{ value: DayOfWeek; label: string }> = [
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
  { value: "sunday", label: "Sunday" },
];

function toTimeInput(value: string): string {
  return value.slice(0, 5);
}

interface ProfileFormState {
  experience_years: number | string;
  hourly_rate: NumericValue;
  certifications: string;
  bio: string;
}

const DOCUMENT_TYPES: Array<{ value: DocumentType; label: string; hint: string }> = [
  { value: "id_proof", label: "Government ID", hint: "Citizenship card, passport, or national ID." },
  { value: "address_proof", label: "Address proof", hint: "Utility bill, lease, or official address letter." },
  { value: "certificate", label: "Care certificate", hint: "Caregiving, first aid, or nursing qualification." },
  { value: "other", label: "Other document", hint: "Any additional document that supports your profile." },
];

const EMPTY_PROFILE: ProfileFormState = {
  experience_years: 0,
  hourly_rate: "",
  certifications: "",
  bio: "",
};

function CaretakerProfilePage() {
  const queryClient = useQueryClient();
  const [profileForm, setProfileForm] = useState<ProfileFormState>(EMPTY_PROFILE);
  const [profileErrors, setProfileErrors] = useState<Record<string, string | undefined>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [savingLocation, setSavingLocation] = useState(false);

  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [savingAvailability, setSavingAvailability] = useState(false);

  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const accountQuery = useQuery({ queryKey: ["account-me"], queryFn: profileService.me });
  const documentsQuery = useQuery({ queryKey: ["my-documents"], queryFn: profileService.documents });
  const availabilityQuery = useQuery({ queryKey: ["my-availability"], queryFn: profileService.availability });

  const account = accountQuery.data;

  useEffect(() => {
    if (!availabilityQuery.data) return;
    setAvailabilitySlots(
      availabilityQuery.data.map((slot) => ({
        day_of_week: slot.day_of_week,
        start_time: toTimeInput(slot.start_time),
        end_time: toTimeInput(slot.end_time),
      })),
    );
  }, [availabilityQuery.data]);

  const addAvailabilitySlot = () => {
    setAvailabilitySlots((previous) => [
      ...previous,
      { day_of_week: "monday", start_time: "09:00", end_time: "17:00" },
    ]);
  };

  const updateAvailabilitySlot = <K extends keyof AvailabilitySlot>(
    index: number,
    field: K,
    value: AvailabilitySlot[K],
  ) => {
    setAvailabilitySlots((previous) =>
      previous.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, [field]: value } : slot,
      ),
    );
  };

  const removeAvailabilitySlot = (index: number) => {
    setAvailabilitySlots((previous) => previous.filter((_, slotIndex) => slotIndex !== index));
  };

  const handleAvailabilitySave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    for (const slot of availabilitySlots) {
      if (!slot.start_time || !slot.end_time) {
        toast.error("Each availability slot needs a start and end time.");
        return;
      }
      if (slot.end_time <= slot.start_time) {
        toast.error("Each slot's end time must be later than its start time.");
        return;
      }
    }
    const keys = new Set(availabilitySlots.map((slot) => `${slot.day_of_week}-${slot.start_time}`));
    if (keys.size !== availabilitySlots.length) {
      toast.error("You have duplicate slots for the same day and start time.");
      return;
    }

    setSavingAvailability(true);
    try {
      await profileService.updateAvailability(availabilitySlots);
      await queryClient.invalidateQueries({ queryKey: ["my-availability"] });
      toast.success("Weekly availability saved.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save your availability."));
    } finally {
      setSavingAvailability(false);
    }
  };

  useEffect(() => {
    if (!account) return;
    const profile = account.profile;
    setProfileForm({
      experience_years: profile?.experience_years ?? 0,
      hourly_rate: profile?.hourly_rate ?? "",
      certifications: profile?.certifications || "",
      bio: profile?.bio || "",
    });
  }, [account]);

  const refreshAccount = () => queryClient.invalidateQueries({ queryKey: ["account-me"] });

  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    if (profileForm.experience_years === "" || Number(profileForm.experience_years) < 0) {
      errors.experience_years = "Enter 0 or more years of experience.";
    }
    if (profileForm.hourly_rate === "" || Number(profileForm.hourly_rate) < 0) {
      errors.hourly_rate = "Enter your hourly rate (0 or more).";
    }
    if (profileForm.bio.length > 1000) errors.bio = "Bio must be 1000 characters or fewer.";
    setProfileErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingProfile(true);
    try {
      await profileService.update({
        experience_years: Number(profileForm.experience_years),
        hourly_rate: Number(profileForm.hourly_rate),
        certifications: profileForm.certifications.trim() || null,
        bio: profileForm.bio.trim() || null,
      });
      await refreshAccount();
      toast.success("Professional profile saved.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save your profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLocationSave = async (payload: LocationPayload) => {
    setSavingLocation(true);
    try {
      await locationService.save(payload);
      await Promise.all([
        refreshAccount(),
        queryClient.invalidateQueries({ queryKey: ["user-profile", String(account?.user_id)] }),
      ]);
      toast.success("Location saved.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save your location."));
    } finally {
      setSavingLocation(false);
    }
  };

  const handleDocumentFile = async (
    type: DocumentType,
    existingDocument: UserDocument | undefined,
    file: File | undefined,
  ) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be 10 MB or smaller.");
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Only PDF, JPG, and PNG files are supported.");
      return;
    }

    setUploadingType(type);
    try {
      if (existingDocument) {
        await profileService.reuploadDocument(type, file);
        toast.success(`${type === "id_proof" ? "ID document" : "Document"} replaced and sent for review.`);
      } else {
        await profileService.uploadDocument(type, file);
        toast.success("Document uploaded and sent for review.");
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-documents"] }),
        queryClient.invalidateQueries({ queryKey: ["account-me"] }),
      ]);
    } catch (error) {
      toast.error(getErrorMessage(error, "Document upload failed."));
    } finally {
      setUploadingType(null);
      if (fileInputs.current[type]) fileInputs.current[type].value = "";
    }
  };

  const handleDeleteDocument = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await profileService.deleteDocument(deleteTarget.document_id);
      await queryClient.invalidateQueries({ queryKey: ["my-documents"] });
      toast.success("Document removed.");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not remove the document."));
    } finally {
      setDeleting(false);
    }
  };

  if (accountQuery.isLoading || documentsQuery.isLoading) {
    return <LoadingState label="Loading your profile..." />;
  }
  if (accountQuery.isError || documentsQuery.isError) {
    return (
      <ErrorState
        message="Your profile could not be loaded."
        onRetry={() => {
          accountQuery.refetch();
          documentsQuery.refetch();
        }}
      />
    );
  }
  if (!account) {
    return <ErrorState message="Profile data is unavailable." onRetry={accountQuery.refetch} />;
  }

  const documents = documentsQuery.data || [];
  const verificationStatus = account.profile?.verification_status || "pending";

  return (
    <div>
      <PageHeader
        eyebrow="Caretaker"
        title="Profile & documents"
        description="A complete, verified profile helps careseekers feel confident choosing you."
        actions={
          <>
            <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium text-muted-foreground">
              <BadgeCheck size={16} className={verificationStatus === "verified" ? "text-emerald-500" : "text-amber-500"} />
              Verification: <StatusBadge status={verificationStatus} />
            </span>
            <Link to={`/users/${account.user_id}`} className="btn-secondary">
              <UserRound size={16} /> View public profile
            </Link>
          </>
        }
      />

      <div className="mb-6">
        <AppearanceSettingsCard />
      </div>

      <div className="card mb-6 p-5 sm:p-6">
        <AvatarUpload name={account.name} avatarUrl={account.avatar_url} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound size={19} />
            </span>
            <div>
              <h2 className="font-semibold text-foreground">Professional profile</h2>
              <p className="mt-1 text-sm text-muted-foreground">Shown to careseekers when you apply to their vacancies.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Years of experience" htmlFor="experience_years" error={profileErrors.experience_years} required>
                <input
                  id="experience_years"
                  type="number"
                  min="0"
                  step="1"
                  className={`input ${profileErrors.experience_years ? "border-rose-400" : ""}`}
                  value={profileForm.experience_years}
                  onChange={(event) => setProfileForm({ ...profileForm, experience_years: event.target.value })}
                />
              </Field>
              <Field label="Hourly rate (Rs.)" htmlFor="hourly_rate" error={profileErrors.hourly_rate} required>
                <input
                  id="hourly_rate"
                  type="number"
                  min="0"
                  step="0.01"
                  className={`input ${profileErrors.hourly_rate ? "border-rose-400" : ""}`}
                  placeholder="500"
                  value={profileForm.hourly_rate}
                  onChange={(event) => setProfileForm({ ...profileForm, hourly_rate: event.target.value })}
                />
              </Field>
            </div>

            <Field label="Certifications & training" htmlFor="certifications" hint="Separate multiple items with commas.">
              <input
                id="certifications"
                className="input"
                placeholder="First aid, elderly care training"
                value={profileForm.certifications}
                onChange={(event) => setProfileForm({ ...profileForm, certifications: event.target.value })}
              />
            </Field>

            <Field label="About you" htmlFor="bio" error={profileErrors.bio} hint={`${profileForm.bio.length}/1000 characters`}>
              <textarea
                id="bio"
                rows={4}
                className={`textarea ${profileErrors.bio ? "border-rose-400" : ""}`}
                placeholder="Share your caregiving experience, strengths, and the kind of support you provide."
                value={profileForm.bio}
                onChange={(event) => setProfileForm({ ...profileForm, bio: event.target.value })}
              />
            </Field>

            <button type="submit" className="btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save professional profile"}
            </button>
          </form>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <MapPin size={19} />
            </span>
            <div>
              <h2 className="font-semibold text-foreground">Service location</h2>
              <p className="mt-1 text-sm text-muted-foreground">Where you are based, used for nearby caretaker search.</p>
            </div>
          </div>

          <div className="mt-5">
            <LocationForm
              key={`${account.profile?.location?.address || "empty"}-${account.profile?.location?.latitude ?? ""}-${account.profile?.location?.longitude ?? ""}`}
              initialLocation={account.profile?.location || {}}
              onSave={handleLocationSave}
              saving={savingLocation}
              idPrefix="profile"
            />
          </div>

          <div className="mt-6 rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">
            <p className="font-semibold text-foreground">Verification status</p>
            <p className="mt-1 leading-relaxed">
              Documents are reviewed by an administrator. Once approved, the document status below changes to{" "}
              <span className="font-medium text-emerald-700">approved</span>.
            </p>
          </div>
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Clock size={19} />
          </span>
          <div>
            <h2 className="font-semibold text-foreground">Weekly availability</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Careseekers use this to find caretakers available on a specific day and time.
            </p>
          </div>
        </div>

        <div className="mt-5">
          {availabilityQuery.isLoading ? (
            <LoadingState label="Loading availability..." />
          ) : availabilityQuery.isError ? (
            <ErrorState
              message={getErrorMessage(availabilityQuery.error, "Availability could not be loaded.")}
              onRetry={availabilityQuery.refetch}
            />
          ) : (
            <form onSubmit={handleAvailabilitySave} className="space-y-4">
              {availabilitySlots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-muted-foreground">
                  No availability added yet. Add your typical working hours so careseekers can find you.
                </p>
              ) : (
                <div className="space-y-3">
                  {availabilitySlots.map((slot, index) => (
                    <div
                      key={`${index}-${slot.day_of_week}-${slot.start_time}`}
                      className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end"
                    >
                      <div>
                        <label htmlFor={`availability-day-${index}`} className="label">Day</label>
                        <select
                          id={`availability-day-${index}`}
                          className="select"
                          value={slot.day_of_week}
                          onChange={(event) =>
                            updateAvailabilitySlot(index, "day_of_week", event.target.value as DayOfWeek)
                          }
                        >
                          {DAYS.map((day) => (
                            <option key={day.value} value={day.value}>{day.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`availability-start-${index}`} className="label">Start time</label>
                        <input
                          id={`availability-start-${index}`}
                          type="time"
                          className="input"
                          value={slot.start_time}
                          onChange={(event) =>
                            updateAvailabilitySlot(index, "start_time", event.target.value)
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor={`availability-end-${index}`} className="label">End time</label>
                        <input
                          id={`availability-end-${index}`}
                          type="time"
                          className="input"
                          value={slot.end_time}
                          onChange={(event) =>
                            updateAvailabilitySlot(index, "end_time", event.target.value)
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="btn-ghost h-11 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        onClick={() => removeAvailabilitySlot(index)}
                        aria-label={`Remove availability slot ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn-secondary" onClick={addAvailabilitySlot}>
                  <Plus size={16} /> Add time slot
                </button>
                <button type="submit" className="btn-primary" disabled={savingAvailability}>
                  {savingAvailability ? "Saving..." : "Save availability"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">Verification documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload PDF, JPG, or PNG files up to 10 MB. You can replace a document at any time; replacements return to pending review.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {DOCUMENT_TYPES.map((type) => {
            const document = documents.find((item) => item.document_type === type.value);
            const isUploading = uploadingType === type.value;
            return (
              <article key={type.value} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-muted-foreground">
                      <FileText size={18} />
                    </span>
                    <div>
                      <h3 className="font-semibold text-foreground">{type.label}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">{type.hint}</p>
                    </div>
                  </div>
                  {document && <StatusBadge status={document.status} />}
                </div>

                {document ? (
                  <div className="mt-4 rounded-xl bg-muted/40 px-3.5 py-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground/80">
                      <FileCheck2 size={16} className="text-muted-foreground" /> Document uploaded
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Uploaded {new Date(document.uploaded_at).toLocaleDateString()}</p>
                    <a
                      href={document.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      View uploaded file
                    </a>
                    {document.status === "rejected" && document.rejection_reason && (
                      <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-2 text-xs text-rose-700">
                        Reason: {document.rejection_reason}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-slate-300 px-3.5 py-4 text-center text-sm text-muted-foreground">
                    No document uploaded yet.
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input
                    ref={(node) => { fileInputs.current[type.value] = node; }}
                    id={`document-${type.value}`}
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    className="hidden"
                    onChange={(event) => handleDocumentFile(type.value, document, event.target.files?.[0])}
                  />
                  <label htmlFor={`document-${type.value}`} className={`btn-secondary cursor-pointer ${isUploading ? "pointer-events-none opacity-50" : ""}`}>
                    <Upload size={15} /> {isUploading ? "Uploading..." : document ? "Replace file" : "Upload file"}
                  </label>
                  {document && (
                    <button
                      type="button"
                      className="btn-ghost text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => setDeleteTarget(document)}
                    >
                      <Trash2 size={15} /> Remove
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Remove this document?"
        description="The file will be deleted from storage and removed from your profile. An approved verification may no longer be valid."
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep document
            </button>
            <button type="button" className="btn-danger" onClick={handleDeleteDocument} disabled={deleting}>
              {deleting ? "Removing..." : "Remove document"}
            </button>
          </>
        }
      />
    </div>
  );
}

export default CaretakerProfilePage;


