import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileSignature,
  PlayCircle,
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
import { useAuth } from "@/features/auth/context/AuthContext";
import { agreementService } from "@/features/agreements/services/agreementService";
import { formatCurrency, formatDate, roleLabel } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { AgreementStatus } from "@/features/agreements/types/agreement";

const FILTERS = [
  "all",
  "pending",
  "awaiting_payment",
  "active",
  "completion_requested",
  "completed",
  "terminated",
];

function AgreementsPage() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState("all");
  const agreementsQuery = useQuery({ queryKey: ["agreements"], queryFn: agreementService.list });
  const agreements = useMemo(() => agreementsQuery.data || [], [agreementsQuery.data]);

  const filtered = statusFilter === "all"
    ? agreements
    : agreements.filter((item) => item.agreement_status === statusFilter);

  if (agreementsQuery.isLoading) return <LoadingState label="Loading agreements..." />;
  if (agreementsQuery.isError) {
    return <ErrorState message={getErrorMessage(agreementsQuery.error, "Agreements could not be loaded.")} onRetry={agreementsQuery.refetch} />;
  }

  const count = (status: AgreementStatus) => agreements.filter((item) => item.agreement_status === status).length;

  return (
    <div>
      <PageHeader
        eyebrow={roleLabel(user?.role)}
        title="Agreements"
        description={
          user?.role === "caretaker"
            ? "Review agreements offered by careseekers. Accept an agreement, then start work once the careseeker funds escrow."
            : "Review agreements created from accepted applications, fund escrow so work can begin, and confirm completion when the caretaker finishes."
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Pending acceptance" value={count("pending")} icon={Clock} tone="amber" />
        <StatCard label="Awaiting funding" value={count("awaiting_payment")} icon={Wallet} tone="amber" />
        <StatCard label="Active work" value={count("active")} icon={PlayCircle} tone="blue" />
        <StatCard label="Completion requested" value={count("completion_requested")} icon={FileSignature} tone="violet" />
        <StatCard label="Completed" value={count("completed")} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="my-6 flex flex-wrap gap-2">
        {FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold capitalize transition ${
              statusFilter === status
                ? "bg-blue-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {status === "all" ? "All" : status.replace("_", " ")}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title={agreements.length ? "No agreements match this filter" : "No agreements yet"}
          description={
            agreements.length
              ? "Choose another status filter to see your other agreements."
              : user?.role === "caretaker"
                ? "When a careseeker accepts your application, the agreement they create will appear here."
                : "Accept a caretaker from an applicant list to generate an agreement."
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((agreement) => (
            <Link
              key={agreement.agreement_id}
              to={`/agreements/${agreement.agreement_id}`}
              className="card block p-5 transition hover:border-blue-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={agreement.agreement_status} label={agreement.status_label} />
                    {agreement.open_disputes > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                        <AlertTriangle size={13} /> {agreement.open_disputes} active dispute{agreement.open_disputes === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 text-lg font-semibold text-slate-900">{agreement.vacancy_title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{agreement.vacancy_location}</p>
                </div>
                <ArrowRight size={18} className="mt-1 shrink-0 text-slate-400" />
              </div>

              <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                <span><span className="text-slate-400">Caretaker:</span> {agreement.caretaker_name}</span>
                <span><span className="text-slate-400">Careseeker:</span> {agreement.careseeker_name}</span>
                <span><span className="text-slate-400">Price:</span> {formatCurrency(agreement.agreed_price)}</span>
                <span><span className="text-slate-400">Dates:</span> {formatDate(agreement.start_date)} – {formatDate(agreement.end_date)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default AgreementsPage;
