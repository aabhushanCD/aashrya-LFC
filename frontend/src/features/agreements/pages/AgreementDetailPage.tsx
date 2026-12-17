import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  FileSignature,
  PlayCircle,
  ShieldAlert,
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
import { agreementService } from "@/features/agreements/services/agreementService";
import AgreementReviewSection from "@/features/reviews/components/AgreementReviewSection";
import AgreementChat from "@/features/messages/components/AgreementChat";
import AgreementPaymentSection from "@/features/payments/components/AgreementPaymentSection";
import { formatCurrency, formatDate, formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

function AgreementDetailPage() {
  const { agreementId } = useParams<{ agreementId: string }>();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);
  const [reason, setReason] = useState("");

  const agreementQuery = useQuery({
    queryKey: ["agreement", agreementId],
    queryFn: () => agreementService.get(agreementId ?? ""),
    enabled: Boolean(agreementId),
  });

  if (agreementQuery.isLoading) return <LoadingState label="Loading agreement..." />;
  if (agreementQuery.isError) {
    return <ErrorState message={getErrorMessage(agreementQuery.error, "Agreement could not be loaded.")} onRetry={agreementQuery.refetch} />;
  }
  if (!agreementQuery.data) {
    return <ErrorState message="Agreement data is unavailable." onRetry={agreementQuery.refetch} />;
  }

  const agreement = agreementQuery.data;
  const isCaretaker = agreement.caretaker_user_id === user?.id;
  const isCareseeker = agreement.careseeker === user?.id;
  const status = agreement.agreement_status;
  const isFinal = ["completed", "terminated"].includes(status);
  const canTerminate = (isCaretaker || isCareseeker) && !isFinal;
  const canDispute =
    (isCaretaker || isCareseeker) &&
    ["active", "completion_requested", "completed", "terminated"].includes(status);
  const counterpartyId = isCaretaker ? agreement.careseeker : agreement.caretaker_user_id;
  const counterpartyName = isCaretaker ? agreement.careseeker_name : agreement.caretaker_name;
  const canReview = (isCaretaker || isCareseeker) && status === "completed";
  const isAdminViewer = user?.role === "admin";
  const backTarget = isAdminViewer ? "/admin/payments" : `/${user?.role}/agreements`;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agreement", agreementId] }),
      queryClient.invalidateQueries({ queryKey: ["agreements"] }),
    ]);

  const runAction = async (action: () => Promise<unknown>, successMessage: string) => {
    setProcessing(true);
    try {
      await action();
      await refresh();
      toast.success(successMessage);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the agreement."));
    } finally {
      setProcessing(false);
    }
  };

  const handleTerminate = async () => {
    if (reason.trim().length < 5) {
      toast.error("Give a short reason (at least 5 characters).");
      return;
    }
    await runAction(
      () => agreementService.terminate(agreement.agreement_id, reason.trim()),
      "Agreement terminated.",
    );
    setTerminateOpen(false);
    setReason("");
  };

  const workStarted = ["active", "completion_requested", "completed"].includes(status);
  const steps = [
    { label: "Agreement created", done: true, icon: FileSignature },
    { label: "Caretaker accepted", done: Boolean(agreement.accepted_at), icon: PlayCircle },
    { label: "Escrow funded — work started", done: workStarted, icon: Wallet },
    { label: "Completion requested", done: Boolean(agreement.completion_requested_at), icon: Clock },
    { label: "Completed", done: Boolean(agreement.completed_at), icon: CheckCircle2 },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Agreement"
        title={agreement.vacancy_title}
        description={`${agreement.caretaker_name} (caretaker) and ${agreement.careseeker_name} (careseeker)`}
        actions={
          <>
            <Link to={backTarget} className="btn-secondary"><ArrowLeft size={16} /> Back</Link>
            {canDispute && (
              <Link to={`/${user.role}/disputes?agreement=${agreement.agreement_id}&new=1`} className="btn-secondary text-rose-600 hover:bg-rose-50">
                <ShieldAlert size={16} /> Raise a dispute
              </Link>
            )}
          </>
        }
      />

      <section className="card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={status} label={agreement.status_label} />
          <span className="text-xs text-slate-500">{agreement.agreement_id}</span>
        </div>

        {status === "terminated" ? (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <p className="font-semibold">Agreement terminated</p>
            <p className="mt-1">{agreement.termination_reason}</p>
            <p className="mt-2 text-xs">Terminated {formatDateTime(agreement.terminated_at)}</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className={`rounded-xl border p-4 ${step.done ? "border-blue-200 bg-blue-50/60" : "border-slate-200 bg-slate-50"}`}>
                  <Icon size={18} className={step.done ? "text-blue-600" : "text-slate-400"} />
                  <p className={`mt-2 text-sm font-semibold ${step.done ? "text-blue-900" : "text-slate-500"}`}>{step.label}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Agreement document</h2>
            <div className="mt-4 whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-5 font-mono text-sm leading-relaxed text-slate-700">
              {agreement.final_text}
            </div>
          </section>

          {(isCaretaker || isCareseeker || isAdminViewer) && (
            <AgreementPaymentSection
              agreementId={agreement.agreement_id}
              agreedPrice={agreement.agreed_price}
              isCareseeker={isCareseeker}
              isAdmin={isAdminViewer}
              agreementStatus={status}
            />
          )}

          {(isCaretaker || isCareseeker) && (
            <AgreementChat
              agreementId={agreement.agreement_id}
              counterpartyName={counterpartyName}
            />
          )}

          {canReview && (
            <AgreementReviewSection
              jobId={agreement.vacancy_id}
              revieweeId={counterpartyId}
              revieweeName={counterpartyName}
            />
          )}

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Related disputes</h2>
            {agreement.disputes?.length ? (
              <div className="mt-4 space-y-3">
                {agreement.disputes.map((dispute) => (
                  <Link key={dispute.dispute_id} to={`/disputes/${dispute.dispute_id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-slate-50">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{dispute.category_label} · {dispute.priority_label} priority</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{dispute.issue_description}</p>
                    </div>
                    <StatusBadge status={dispute.status} label={dispute.status_label} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No disputes have been raised on this agreement.</p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Terms at a glance</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div><dt className="text-xs text-slate-500">Agreed price</dt><dd className="mt-1 inline-flex items-center gap-2 font-semibold text-slate-800"><Wallet size={15} /> {formatCurrency(agreement.agreed_price)}</dd></div>
              <div><dt className="text-xs text-slate-500">Dates</dt><dd className="mt-1 font-semibold text-slate-800">{formatDate(agreement.start_date)} – {formatDate(agreement.end_date)}</dd></div>
              <div><dt className="text-xs text-slate-500">Schedule</dt><dd className="mt-1 font-medium text-slate-800">{agreement.work_schedule || "—"}</dd></div>
              <div><dt className="text-xs text-slate-500">Vacancy</dt><dd className="mt-1 inline-flex items-center gap-2 font-medium text-slate-800"><Briefcase size={15} /> {agreement.vacancy_title}</dd></div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Actions</h2>
            <div className="mt-4 space-y-2">
              {isCaretaker && status === "pending" && (
                <button
                  type="button"
                  className="btn-primary w-full"
                  disabled={processing}
                  onClick={() => runAction(() => agreementService.accept(agreement.agreement_id), "Agreement accepted. Waiting for the careseeker to fund escrow.")}
                >
                  <PlayCircle size={16} /> {processing ? "Accepting..." : "Accept agreement"}
                </button>
              )}
              {isCaretaker && status === "awaiting_payment" && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Waiting for {agreement.careseeker_name} to fund escrow. You can start work once the
                  escrow is funded.
                </p>
              )}
              {isCareseeker && status === "pending" && (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
                  Waiting for {agreement.caretaker_name} to accept the agreement. Escrow funding opens
                  after acceptance.
                </p>
              )}
              {isCareseeker && status === "awaiting_payment" && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Fund the escrow below so {agreement.caretaker_name} can start work.
                </p>
              )}
              {isCaretaker && status === "active" && (
                <button
                  type="button"
                  className="btn-primary w-full"
                  disabled={processing}
                  onClick={() => runAction(() => agreementService.requestCompletion(agreement.agreement_id), "Completion requested.")}
                >
                  <CheckCircle2 size={16} /> {processing ? "Requesting..." : "Request completion"}
                </button>
              )}
              {isCareseeker && status === "completion_requested" && (
                <button
                  type="button"
                  className="btn-success w-full"
                  disabled={processing}
                  onClick={() => runAction(() => agreementService.confirmCompletion(agreement.agreement_id), "Agreement completed.")}
                >
                  <CheckCircle2 size={16} /> {processing ? "Confirming..." : "Confirm completion"}
                </button>
              )}
              {canTerminate && (
                <button
                  type="button"
                  className="btn-secondary w-full text-rose-600 hover:bg-rose-50"
                  onClick={() => setTerminateOpen(true)}
                >
                  <XCircle size={16} /> Terminate agreement
                </button>
              )}
              {isAdminViewer && !isCaretaker && !isCareseeker && (
                <p className="text-sm text-slate-500">You are viewing this agreement as an administrator.</p>
              )}
              {isFinal && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">This agreement is finalised and has no further actions.</p>}
            </div>
          </section>

          {agreement.open_disputes > 0 && (
            <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <p className="inline-flex items-center gap-2 font-semibold"><AlertTriangle size={16} /> Active dispute in progress</p>
              <p className="mt-1">An administrator is reviewing a dispute on this agreement.</p>
            </section>
          )}
        </aside>
      </div>

      <Modal
        open={terminateOpen}
        onClose={() => !processing && setTerminateOpen(false)}
        title="Terminate this agreement?"
        description="Both parties will see that the agreement ended early. Explain the reason clearly."
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setTerminateOpen(false)} disabled={processing}>Keep agreement</button>
            <button type="button" className="btn-danger" onClick={handleTerminate} disabled={processing}>
              {processing ? "Terminating..." : "Terminate agreement"}
            </button>
          </>
        }
      >
        <Field label="Reason for termination" htmlFor="termination-reason" required>
          <textarea
            id="termination-reason"
            rows={3}
            className="textarea"
            placeholder="Explain why the agreement cannot continue..."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
      </Modal>
    </div>
  );
}

export default AgreementDetailPage;
