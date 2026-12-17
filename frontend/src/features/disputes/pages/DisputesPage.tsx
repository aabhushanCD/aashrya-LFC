import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PlusCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from "@/shared/components/ui";
import { useAuth } from "@/features/auth/context/AuthContext";
import { disputeService } from "@/features/disputes/services/disputeService";
import { agreementService } from "@/features/agreements/services/agreementService";
import DisputeCard from "@/features/disputes/components/DisputeCard";
import NewDisputeModal from "@/features/disputes/components/NewDisputeModal";
import { getErrorMessage } from "@/shared/utils/errors";

function DisputesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === "admin";
  const preselectedAgreement = searchParams.get("agreement") || "";
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(Boolean(preselectedAgreement && searchParams.get("new")));

  const disputesQuery = useQuery({
    queryKey: ["disputes"],
    queryFn: () => disputeService.list(),
  });
  const agreementsQuery = useQuery({
    queryKey: ["agreements"],
    queryFn: agreementService.list,
    enabled: !isAdmin,
  });

  const disputes = useMemo(() => disputesQuery.data || [], [disputesQuery.data]);
  const agreements = useMemo(
    () =>
      (agreementsQuery.data || []).filter((agreement) =>
        ["active", "completion_requested", "completed", "terminated"].includes(agreement.agreement_status),
      ),
    [agreementsQuery.data],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return disputes.filter((dispute) => {
      const matchesStatus = statusFilter === "all" || dispute.status === statusFilter;
      const matchesSearch =
        !term ||
        dispute.vacancy_title.toLowerCase().includes(term) ||
        dispute.issue_description.toLowerCase().includes(term) ||
        (dispute.opened_by_name || "").toLowerCase().includes(term) ||
        (dispute.caretaker_name || "").toLowerCase().includes(term) ||
        (dispute.careseeker_name || "").toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [disputes, statusFilter, search]);

  if (disputesQuery.isLoading || (!isAdmin && agreementsQuery.isLoading)) {
    return <LoadingState label="Loading disputes..." />;
  }
  if (disputesQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(disputesQuery.error, "Disputes could not be loaded.")}
        onRetry={disputesQuery.refetch}
      />
    );
  }

  const counts = {
    open: disputes.filter((item) => item.status === "open").length,
    under_review: disputes.filter((item) => item.status === "under_review").length,
    resolved: disputes.filter((item) => item.status === "resolved").length,
  };

  return (
    <div>
      <PageHeader
        eyebrow={isAdmin ? "Administration" : "Agreements & disputes"}
        title={isAdmin ? "Dispute resolution" : "Disputes"}
        description={
          isAdmin
            ? "Review disagreements raised on agreements, record decisions, and keep the resolution history clear."
            : "Raise a concern about an agreement and follow how it is being handled."
        }
        actions={
          !isAdmin ? (
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
              <PlusCircle size={17} /> Raise a dispute
            </button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total disputes" value={disputes.length} icon={ShieldCheck} tone="slate" />
        <StatCard label="Open" value={counts.open} hint="Waiting for review" icon={AlertTriangle} tone="rose" />
        <StatCard label="Under review" value={counts.under_review} hint="Being handled by admin" icon={Clock} tone="blue" />
        <StatCard label="Resolved" value={counts.resolved} hint="Decision recorded" icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="card my-6 grid gap-3 p-4 md:grid-cols-[1.5fr_auto]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search vacancy, people, or issue..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search disputes"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", "open", "under_review", "resolved", "closed"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`h-11 rounded-xl px-3.5 text-sm font-semibold capitalize transition ${
                statusFilter === status
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {status === "all" ? "All" : status.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={disputes.length ? "No disputes match these filters" : "No disputes yet"}
          description={
            disputes.length
              ? "Try a different status or clear your search."
              : isAdmin
                ? "When a careseeker or caretaker raises a dispute, it will appear here for review."
                : "If something goes wrong with an agreement, you can raise a dispute here and an admin will review it."
          }
          action={
            !isAdmin && !disputes.length ? (
              <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
                <PlusCircle size={16} /> Raise a dispute
              </button>
            ) : disputes.length ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setStatusFilter("all"); setSearch(""); }}
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((dispute) => (
            <DisputeCard key={dispute.dispute_id} dispute={dispute} />
          ))}
        </div>
      )}

      {createOpen && (
        <NewDisputeModal
          agreements={agreements}
          preselectedAgreementId={preselectedAgreement}
          onClose={() => setCreateOpen(false)}
          onCreated={(dispute) => navigate(`/disputes/${dispute.dispute_id}`)}
        />
      )}
    </div>
  );
}

export default DisputesPage;
