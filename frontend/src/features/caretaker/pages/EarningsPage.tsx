import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { CheckCircle2, Clock, Wallet } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { paymentService } from "@/features/payments/services/paymentService";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { PayoutMethod } from "@/features/payments/types/payment";

interface PayoutFormState {
  amount: string;
  method: PayoutMethod;
  account_name: string;
  account_number: string;
}

const EMPTY_FORM: PayoutFormState = {
  amount: "",
  method: "esewa",
  account_name: "",
  account_number: "",
};

function EarningsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PayoutFormState>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const earningsQuery = useQuery({
    queryKey: ["caretaker-earnings"],
    queryFn: paymentService.earnings,
  });

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const amount = Number(form.amount);
    const available = Number(earningsQuery.data?.available_balance || 0);
    if (!form.amount || Number.isNaN(amount) || amount <= 0) {
      setError("Enter a valid payout amount.");
      return;
    }
    if (amount > available) {
      setError(`Amount exceeds available balance of ${formatCurrency(available)}.`);
      return;
    }
    if (!form.account_name.trim() || !form.account_number.trim()) {
      setError("Account name and account number are required.");
      return;
    }

    setSubmitting(true);
    try {
      await paymentService.requestPayout({
        amount: form.amount,
        method: form.method,
        account_name: form.account_name.trim(),
        account_number: form.account_number.trim(),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["caretaker-earnings"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
      ]);
      toast.success("Payout request submitted for admin review.");
      setForm(EMPTY_FORM);
    } catch (requestError) {
      const message = getErrorMessage(requestError, "Could not submit the payout request.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (earningsQuery.isLoading) {
    return <LoadingState label="Loading earnings..." />;
  }
  if (earningsQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(earningsQuery.error, "Earnings could not be loaded.")}
        onRetry={earningsQuery.refetch}
      />
    );
  }

  const overview = earningsQuery.data;
  if (!overview) {
    return <ErrorState message="Earnings data is unavailable." onRetry={earningsQuery.refetch} />;
  }

  const available = Number(overview.available_balance || 0);

  return (
    <div>
      <PageHeader
        eyebrow="Caretaker"
        title="Earnings &amp; payouts"
        description="Track released payments and request payouts once escrow funds are released."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Available balance"
          value={formatCurrency(overview.available_balance)}
          hint="Ready to request"
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="Held in escrow"
          value={formatCurrency(overview.held_total)}
          hint="Awaiting release"
          icon={Clock}
          tone="blue"
        />
        <StatCard
          label="Released total"
          value={formatCurrency(overview.released_total)}
          hint="All released earnings"
          icon={CheckCircle2}
          tone="violet"
        />
        <StatCard
          label="Pending payouts"
          value={formatCurrency(overview.pending_total)}
          hint="Requested or processing"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Paid out"
          value={formatCurrency(overview.paid_total)}
          hint="Completed payouts"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="card p-6">
          <h2 className="font-semibold text-slate-900">Request a payout</h2>
          <p className="mt-1 text-sm text-slate-500">
            Payouts are reviewed and processed by an administrator.
          </p>

          <form onSubmit={handleRequest} className="mt-5 space-y-4" noValidate>
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}
            <Field
              label="Amount (Rs.)"
              htmlFor="payout-amount"
              hint={`Available: ${formatCurrency(overview.available_balance)}`}
              required
            >
              <input
                id="payout-amount"
                type="number"
                min="0"
                step="0.01"
                className="input"
                value={form.amount}
                onChange={(event) => setForm({ ...form, amount: event.target.value })}
              />
            </Field>
            <Field label="Payout method" htmlFor="payout-method" required>
              <select
                id="payout-method"
                className="select"
                value={form.method}
                onChange={(event) =>
                  setForm({ ...form, method: event.target.value as PayoutMethod })
                }
              >
                <option value="esewa">eSewa</option>
                <option value="khalti">Khalti</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Account name" htmlFor="payout-account-name" required>
                <input
                  id="payout-account-name"
                  className="input"
                  value={form.account_name}
                  onChange={(event) => setForm({ ...form, account_name: event.target.value })}
                />
              </Field>
              <Field label="Account number" htmlFor="payout-account-number" required>
                <input
                  id="payout-account-number"
                  className="input"
                  value={form.account_number}
                  onChange={(event) => setForm({ ...form, account_number: event.target.value })}
                />
              </Field>
            </div>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || available <= 0}
            >
              {submitting ? "Submitting..." : "Request payout"}
            </button>
            {available <= 0 && (
              <p className="text-xs text-slate-500">
                No available balance yet. Released escrow payments become available here.
              </p>
            )}
          </form>
        </section>

        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Payout requests</h2>
            {overview.payouts.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                No payout requests yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {overview.payouts.map((payout) => (
                  <div key={payout.payout_id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(payout.amount)} · {payout.method_label}
                      </p>
                      <StatusBadge status={payout.status} label={payout.status_label} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {payout.account_name} · {payout.account_number} · Requested{" "}
                      {formatDateTime(payout.requested_at)}
                    </p>
                    {payout.processed_at && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Processed {formatDateTime(payout.processed_at)}
                      </p>
                    )}
                    {payout.rejection_reason && (
                      <p className="mt-1 rounded-lg bg-rose-50 px-2.5 py-2 text-xs text-rose-700">
                        Reason: {payout.rejection_reason}
                      </p>
                    )}
                    {payout.note && !payout.rejection_reason && (
                      <p className="mt-1 text-xs text-slate-500">Note: {payout.note}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Released payments</h2>
            {overview.released_payments.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No released payments yet. Escrow releases appear here once the careseeker or an admin releases them.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {overview.released_payments.map((payment) => (
                  <div key={payment.payment_id} className="flex flex-wrap items-center justify-between gap-2 py-3.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{payment.vacancy_title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {payment.release_date ? formatDateTime(payment.release_date) : formatDateTime(payment.paid_at)}
                        {" · "}via {payment.gateway}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-emerald-700">
                      {formatCurrency(payment.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {overview.held_payments.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-slate-900">Held in escrow</h2>
              <p className="mt-1 text-sm text-slate-500">
                {formatCurrency(overview.held_total)} across {overview.held_payments.length} funded
                agreement{overview.held_payments.length === 1 ? "" : "s"}. These become available after escrow release.
              </p>
            </section>
          )}
        </div>
      </div>

      {overview.payouts.length === 0 && overview.released_payments.length === 0 && available <= 0 && (
        <div className="mt-6">
          <EmptyState
            icon={Wallet}
            title="No earnings yet"
            description="Once you complete a funded agreement and escrow is released, your earnings will appear here."
          />
        </div>
      )}
    </div>
  );
}

export default EarningsPage;
