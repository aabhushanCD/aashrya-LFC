import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { CheckCircle2, Clock, Search, Wallet, XCircle } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { paymentService } from "@/features/payments/services/paymentService";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type {
  PayoutProcessPayload,
  PayoutRequestItem,
} from "@/features/payments/types/payment";

interface PayoutFilters {
  status?: string;
  method?: string;
  search?: string;
}

function AdminPayoutsPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<PayoutFilters>({});
  const [searchDraft, setSearchDraft] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{
    status: "paid" | "rejected";
    payout: PayoutRequestItem;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const payoutsQuery = useQuery({
    queryKey: ["admin-payouts", filters],
    queryFn: () => paymentService.adminPayouts(filters),
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-payouts"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
    ]);

  const updatePayout = async (
    payout: PayoutRequestItem,
    payload: PayoutProcessPayload,
    successMessage: string,
  ) => {
    setProcessingId(payout.payout_id);
    try {
      await paymentService.updatePayout(payout.payout_id, payload);
      await refresh();
      toast.success(successMessage);
      setDecision(null);
      setReason("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the payout request."));
    } finally {
      setProcessingId(null);
      setSubmittingDecision(false);
    }
  };

  const handleDecisionSubmit = async () => {
    if (!decision) return;
    if (decision.status === "rejected" && reason.trim().length < 3) {
      toast.error("Give a short reason for rejecting this payout.");
      return;
    }
    setSubmittingDecision(true);
    if (decision.status === "paid") {
      await updatePayout(
        decision.payout,
        { status: "paid", note: reason.trim() },
        "Payout marked as paid.",
      );
    } else {
      await updatePayout(
        decision.payout,
        { status: "rejected", rejection_reason: reason.trim() },
        "Payout request rejected.",
      );
    }
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilters((previous) => ({ ...previous, search: searchDraft.trim() }));
  };

  if (payoutsQuery.isLoading) return <LoadingState label="Loading payout requests..." />;
  if (payoutsQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(payoutsQuery.error, "Payout requests could not be loaded.")}
        onRetry={payoutsQuery.refetch}
      />
    );
  }

  const overview = payoutsQuery.data;
  const summary = overview?.summary;
  const payouts = overview?.payouts || [];

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Payouts"
        description="Review caretaker payout requests, mark them processing, paid, or rejected, and keep an audit trail."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Requested"
          value={formatCurrency(summary?.requested?.total || 0)}
          hint={`${summary?.requested?.count ?? 0} awaiting review`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Processing"
          value={formatCurrency(summary?.processing?.total || 0)}
          hint={`${summary?.processing?.count ?? 0} in progress`}
          icon={Wallet}
          tone="blue"
        />
        <StatCard
          label="Paid out"
          value={formatCurrency(summary?.paid?.total || 0)}
          hint={`${summary?.paid?.count ?? 0} completed`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Rejected"
          value={formatCurrency(summary?.rejected?.total || 0)}
          hint={`${summary?.rejected?.count ?? 0} rejected`}
          icon={XCircle}
          tone="rose"
        />
      </div>

      <form onSubmit={handleSearch} className="card my-6 grid gap-3 p-4 md:grid-cols-[1.5fr_1fr_1fr_auto]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search caretaker, account name, or number"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            aria-label="Search payout requests"
          />
        </div>
        <select
          className="select"
          value={filters.status || ""}
          onChange={(event) => setFilters({ ...filters, status: event.target.value })}
          aria-label="Filter payouts by status"
        >
          <option value="">All statuses</option>
          <option value="requested">Requested</option>
          <option value="processing">Processing</option>
          <option value="paid">Paid</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          className="select"
          value={filters.method || ""}
          onChange={(event) => setFilters({ ...filters, method: event.target.value })}
          aria-label="Filter payouts by method"
        >
          <option value="">All methods</option>
          <option value="esewa">eSewa</option>
          <option value="khalti">Khalti</option>
          <option value="bank_transfer">Bank Transfer</option>
        </select>
        <button type="submit" className="btn-primary">
          <Search size={16} /> Search
        </button>
      </form>

      {payouts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payout requests match these filters"
          description="Caretakers can request payouts from their earnings page once escrowed payments are released."
        />
      ) : (
        <div className="space-y-4">
          {payouts.map((payout) => {
            const isFinal = ["paid", "rejected"].includes(payout.status);
            const isBusy = processingId === payout.payout_id;

            return (
              <article key={payout.payout_id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">
                        {formatCurrency(payout.amount)} · {payout.caretaker_name}
                      </h2>
                      <StatusBadge status={payout.status} label={payout.status_label} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Requested {formatDateTime(payout.requested_at)} · {payout.method_label}
                    </p>
                  </div>
                  {!isFinal && (
                    <div className="flex flex-wrap gap-2">
                      {payout.status === "requested" && (
                        <button
                          type="button"
                          className="btn-secondary h-9 px-3 text-xs"
                          disabled={isBusy}
                          onClick={() =>
                            updatePayout(
                              payout,
                              { status: "processing" },
                              "Payout marked as processing.",
                            )
                          }
                        >
                          {isBusy ? "Updating..." : "Mark processing"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-success h-9 px-3 text-xs"
                        onClick={() => {
                          setReason("");
                          setDecision({ status: "paid", payout });
                        }}
                      >
                        <CheckCircle2 size={15} /> Mark paid
                      </button>
                      <button
                        type="button"
                        className="btn-secondary h-9 px-3 text-xs text-rose-600 hover:bg-rose-50"
                        onClick={() => {
                          setReason("");
                          setDecision({ status: "rejected", payout });
                        }}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Account name</p>
                    <p className="mt-1 font-medium text-slate-800">{payout.account_name}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Account number</p>
                    <p className="mt-1 font-medium text-slate-800">{payout.account_number}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Processed</p>
                    <p className="mt-1 font-medium text-slate-800">
                      {payout.processed_at
                        ? `${formatDateTime(payout.processed_at)}${payout.processed_by_name ? ` · ${payout.processed_by_name}` : ""}`
                        : "Not yet"}
                    </p>
                  </div>
                </div>

                {payout.rejection_reason && (
                  <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                    Rejection reason: {payout.rejection_reason}
                  </p>
                )}
                {payout.note && !payout.rejection_reason && (
                  <p className="mt-3 text-sm text-slate-500">Note: {payout.note}</p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(decision)}
        onClose={() => !submittingDecision && setDecision(null)}
        title={decision?.status === "paid" ? "Mark payout as paid?" : "Reject payout request?"}
        description={
          decision
            ? `${formatCurrency(decision.payout.amount)} for ${decision.payout.caretaker_name} (${decision.payout.method_label} · ${decision.payout.account_number}).`
            : ""
        }
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setDecision(null)}
              disabled={submittingDecision}
            >
              Cancel
            </button>
            <button
              type="button"
              className={decision?.status === "paid" ? "btn-success" : "btn-danger"}
              onClick={handleDecisionSubmit}
              disabled={submittingDecision}
            >
              {submittingDecision
                ? "Updating..."
                : decision?.status === "paid"
                  ? "Mark as paid"
                  : "Reject payout"}
            </button>
          </>
        }
      >
        <Field
          label={decision?.status === "paid" ? "Payment note (optional)" : "Reason for rejection"}
          htmlFor="payout-decision-reason"
          required={decision?.status === "rejected"}
        >
          <textarea
            id="payout-decision-reason"
            rows={3}
            className="textarea"
            placeholder={
              decision?.status === "paid"
                ? "Reference or note about how the payout was sent..."
                : "Explain why this payout is being rejected..."
            }
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
      </Modal>
    </div>
  );
}

export default AdminPayoutsPage;
