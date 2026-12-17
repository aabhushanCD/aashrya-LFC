import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  Gavel,
  Pencil,
  ShieldCheck,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { useAuth } from "@/features/auth/context/AuthContext";
import { disputeService } from "@/features/disputes/services/disputeService";
import { PriorityBadge } from "@/features/disputes/components/DisputeCard";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Dispute, DisputeAdminUpdatePayload, DisputeCategory, DisputePriority } from "@/features/disputes/types/dispute";

interface EditDisputeModalProps {
  dispute: Dispute;
  onClose: () => void;
}

type AdminAction = DisputeAdminUpdatePayload["status"];

const CATEGORIES: Array<{ value: DisputeCategory; label: string }> = [
  { value: "payment", label: "Payment" },
  { value: "care_quality", label: "Care quality" },
  { value: "safety", label: "Safety" },
  { value: "schedule", label: "Schedule" },
  { value: "conduct", label: "Conduct" },
  { value: "other", label: "Other" },
];

function EditDisputeModal({ dispute, onClose }: EditDisputeModalProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{
    category: DisputeCategory;
    priority: DisputePriority;
    issue_description: string;
  }>({
    category: dispute.category,
    priority: dispute.priority,
    issue_description: dispute.issue_description,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (form.issue_description.trim().length < 10) {
      setError("Describe the issue in at least 10 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await disputeService.update(dispute.dispute_id, {
        ...form,
        issue_description: form.issue_description.trim(),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dispute", dispute.dispute_id] }),
        queryClient.invalidateQueries({ queryKey: ["disputes"] }),
      ]);
      toast.success("Dispute updated.");
      onClose();
    } catch (requestError) {
      const message = getErrorMessage(requestError, "Could not update the dispute.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title="Edit dispute"
      description="You can update the details while the dispute is still open."
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" form="edit-dispute-form" className="btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : "Save changes"}
          </button>
        </>
      }
    >
      <form id="edit-dispute-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="edit-dispute-category">
            <select
              id="edit-dispute-category"
              className="select"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value as DisputeCategory })}
            >
              {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Priority" htmlFor="edit-dispute-priority">
            <select
              id="edit-dispute-priority"
              className="select"
              value={form.priority}
              onChange={(event) => setForm({ ...form, priority: event.target.value as DisputePriority })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </Field>
        </div>
        <Field label="Issue description" htmlFor="edit-dispute-description">
          <textarea
            id="edit-dispute-description"
            rows={5}
            className="textarea"
            value={form.issue_description}
            onChange={(event) => setForm({ ...form, issue_description: event.target.value })}
          />
        </Field>
      </form>
    </Modal>
  );
}

function DisputeDetailPage() {
  const { disputeId } = useParams<{ disputeId: string }>();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [action, setAction] = useState<AdminAction | null>(null);
  const [resolution, setResolution] = useState("");
  const [processing, setProcessing] = useState(false);

  const disputeQuery = useQuery({
    queryKey: ["dispute", disputeId],
    queryFn: () => disputeService.get(disputeId ?? ""),
    enabled: Boolean(disputeId),
  });

  if (disputeQuery.isLoading) return <LoadingState label="Loading dispute..." />;
  if (disputeQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(disputeQuery.error, "This dispute could not be loaded.")}
        onRetry={disputeQuery.refetch}
      />
    );
  }
  if (!disputeQuery.data) {
    return <ErrorState message="Dispute data is unavailable." onRetry={disputeQuery.refetch} />;
  }

  const dispute = disputeQuery.data;
  const isAdmin = user?.role === "admin";
  const isOpener = dispute.opened_by === user?.id;
  const isFinal = ["resolved", "closed"].includes(dispute.status);
  const canEdit = isOpener && dispute.status === "open";
  const canWithdraw = isOpener && dispute.status === "open";
  const canAdminAct = isAdmin && !isFinal;
  const backTarget = isAdmin ? "/admin/disputes" : `/${user?.role}/disputes`;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dispute", disputeId] }),
      queryClient.invalidateQueries({ queryKey: ["disputes"] }),
    ]);

  const handleWithdraw = async () => {
    setProcessing(true);
    try {
      await disputeService.withdraw(dispute.dispute_id);
      await refresh();
      toast.success("Dispute withdrawn.");
      setWithdrawOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not withdraw the dispute."));
    } finally {
      setProcessing(false);
    }
  };

  const openAction = (type: AdminAction) => {
    setAction(type);
    setResolution("");
  };

  const handleAdminAction = async () => {
    if (!action) return;
    if (["resolved", "closed"].includes(action) && !resolution.trim()) {
      toast.error("Add a resolution note before continuing.");
      return;
    }
    setProcessing(true);
    try {
      await disputeService.adminUpdate(dispute.dispute_id, {
        status: action,
        resolution: resolution.trim(),
      });
      await refresh();
      toast.success(
        action === "under_review"
          ? "Dispute marked as under review."
          : action === "resolved"
            ? "Dispute resolved."
            : "Dispute closed.",
      );
      setAction(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the dispute."));
    } finally {
      setProcessing(false);
    }
  };

  const steps = [
    { key: "open", label: "Opened", done: true, icon: AlertTriangle },
    {
      key: "under_review",
      label: "Under review",
      done: ["under_review", "resolved", "closed"].includes(dispute.status),
      icon: Clock,
    },
    {
      key: "final",
      label: dispute.status === "closed" ? "Closed" : "Resolved",
      done: isFinal,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow={`Dispute · ${dispute.category_label}`}
        title={dispute.vacancy_title}
        description={`Opened ${formatDateTime(dispute.created_at)} by ${dispute.opened_by_name || "participant"} · ${dispute.dispute_id}`}
        actions={
          <>
            <Link to={backTarget} className="btn-secondary">
              <ArrowLeft size={16} /> All disputes
            </Link>
            {canEdit && (
              <button type="button" className="btn-secondary" onClick={() => setEditOpen(true)}>
                <Pencil size={16} /> Edit
              </button>
            )}
            {canWithdraw && (
              <button
                type="button"
                className="btn-secondary text-rose-600 hover:bg-rose-50"
                onClick={() => setWithdrawOpen(true)}
              >
                <XCircle size={16} /> Withdraw
              </button>
            )}
          </>
        }
      />

      <section className="card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={dispute.status} label={dispute.status_label} />
          <PriorityBadge priority={dispute.priority} label={`${dispute.priority_label} priority`} />
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {dispute.category_label}
          </span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.key}
                className={`rounded-xl border p-4 ${
                  step.done ? "border-blue-200 bg-blue-50/60" : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon size={18} className={step.done ? "text-blue-600" : "text-slate-400"} />
                  <span className="text-xs font-semibold text-slate-400">Step {index + 1}</span>
                </div>
                <p className={`mt-2 text-sm font-semibold ${step.done ? "text-blue-900" : "text-slate-500"}`}>
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Issue description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {dispute.issue_description}
            </p>
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className={dispute.resolution ? "text-emerald-600" : "text-slate-400"} />
              <h2 className="font-semibold text-slate-900">Resolution</h2>
            </div>
            {dispute.resolution ? (
              <>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{dispute.resolution}</p>
                <p className="mt-4 text-xs text-slate-500">
                  Recorded by {dispute.resolved_by_name || "administrator"}
                  {dispute.resolved_at ? ` on ${formatDateTime(dispute.resolved_at)}` : ""}
                </p>
              </>
            ) : (
              <p className="mt-3 rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-500">
                No decision has been recorded yet. The administrator will add a resolution once the dispute is reviewed.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Agreement details</h2>
            <div className="mt-4 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Briefcase size={16} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Vacancy</p>
                  <p className="font-medium text-slate-800">{dispute.vacancy_title}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <UserRound size={16} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Parties</p>
                  <p className="font-medium text-slate-800">{dispute.caretaker_name} (caretaker)</p>
                  <p className="font-medium text-slate-800">{dispute.careseeker_name} (careseeker)</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Wallet size={16} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Agreed price</p>
                  <p className="font-medium text-slate-800">{formatCurrency(dispute.agreed_price)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays size={16} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Agreement status</p>
                  <StatusBadge status={dispute.agreement_status} />
                </div>
              </div>
            </div>
          </section>

          {canAdminAct && (
            <section className="card p-5">
              <div className="flex items-center gap-2">
                <Gavel size={18} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">Admin actions</h2>
              </div>
              <p className="mt-1.5 text-sm text-slate-500">Record the next step in this dispute's lifecycle.</p>
              <div className="mt-4 space-y-2">
                {dispute.status === "open" && (
                  <button type="button" className="btn-primary w-full" onClick={() => openAction("under_review")}>
                    <Clock size={16} /> Start review
                  </button>
                )}
                <button type="button" className="btn-success w-full" onClick={() => openAction("resolved")}>
                  <CheckCircle2 size={16} /> Resolve dispute
                </button>
                {dispute.status === "open" && (
                  <button
                    type="button"
                    className="btn-secondary w-full text-rose-600 hover:bg-rose-50"
                    onClick={() => openAction("closed")}
                  >
                    <XCircle size={16} /> Close without resolution
                  </button>
                )}
              </div>
            </section>
          )}

          {isAdmin && isFinal && (
            <section className="rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-800">
              <p className="font-semibold">This dispute is finalised</p>
              <p className="mt-1">No further status changes are allowed.</p>
            </section>
          )}
        </aside>
      </div>

      {editOpen && <EditDisputeModal dispute={dispute} onClose={() => setEditOpen(false)} />}

      <Modal
        open={withdrawOpen}
        onClose={() => !processing && setWithdrawOpen(false)}
        title="Withdraw this dispute?"
        description="The dispute will be closed with a note that it was withdrawn by the reporter. This cannot be undone."
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setWithdrawOpen(false)} disabled={processing}>
              Keep dispute
            </button>
            <button type="button" className="btn-danger" onClick={handleWithdraw} disabled={processing}>
              {processing ? "Withdrawing..." : "Withdraw dispute"}
            </button>
          </>
        }
      />

      <Modal
        open={Boolean(action)}
        onClose={() => !processing && setAction(null)}
        title={
          action === "under_review"
            ? "Start reviewing this dispute?"
            : action === "resolved"
              ? "Resolve this dispute"
              : "Close this dispute"
        }
        description={
          action === "under_review"
            ? "The dispute will be marked under review and can no longer be edited by the reporter."
            : action === "resolved"
              ? "Record the decision clearly so both parties understand the outcome."
              : "Explain why the dispute is being closed without a resolution."
        }
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setAction(null)} disabled={processing}>
              Cancel
            </button>
            <button
              type="button"
              className={action === "resolved" ? "btn-success" : action === "closed" ? "btn-danger" : "btn-primary"}
              onClick={handleAdminAction}
              disabled={processing}
            >
              {processing ? "Saving..." : action === "under_review" ? "Start review" : action === "resolved" ? "Resolve dispute" : "Close dispute"}
            </button>
          </>
        }
      >
        {action !== "under_review" && (
          <Field
            label="Resolution / decision note"
            htmlFor="admin-resolution"
            required
            hint="This is visible to the reporter and the other party."
          >
            <textarea
              id="admin-resolution"
              rows={4}
              className="textarea"
              placeholder="Summarise what was agreed or decided..."
              value={resolution}
              onChange={(event) => setResolution(event.target.value)}
            />
          </Field>
        )}
      </Modal>
    </div>
  );
}

export default DisputeDetailPage;
