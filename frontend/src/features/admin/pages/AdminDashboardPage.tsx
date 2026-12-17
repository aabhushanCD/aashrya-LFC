import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  FileCheck2,
  HeartHandshake,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { adminService } from "@/features/admin/services/adminService";
import { disputeService } from "@/features/disputes/services/disputeService";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { paymentService } from "@/features/payments/services/paymentService";
import { formatCurrency, formatDate } from "@/shared/utils/format";

function AdminDashboardPage() {
  const usersQuery = useQuery({ queryKey: ["admin-users"], queryFn: adminService.users });
  const documentsQuery = useQuery({ queryKey: ["admin-pending-documents"], queryFn: adminService.pendingDocuments });
  const vacanciesQuery = useQuery({ queryKey: ["admin-vacancies"], queryFn: vacancyService.list });
  const disputesQuery = useQuery({ queryKey: ["disputes"], queryFn: () => disputeService.list() });
  const paymentsQuery = useQuery({ queryKey: ["admin-payment-overview"], queryFn: () => paymentService.adminOverview() });

  const queries = [usersQuery, documentsQuery, vacanciesQuery, disputesQuery, paymentsQuery];

  if (queries.some((query) => query.isLoading)) {
    return <LoadingState label="Loading platform overview..." />;
  }
  if (queries.some((query) => query.isError)) {
    return (
      <ErrorState
        message="The admin overview could not be loaded."
        onRetry={() => {
          queries.forEach((query) => query.refetch());
        }}
      />
    );
  }

  const users = usersQuery.data?.users || [];
  const pendingDocuments = documentsQuery.data || [];
  const vacancies = vacanciesQuery.data || [];
  const caretakers = users.filter((user) => user.role === "caretaker");
  const careseekers = users.filter((user) => user.role === "careseeker");
  const openVacancies = vacancies.filter((vacancy) => vacancy.status === "open");
  const disputes = disputesQuery.data || [];
  const activeDisputes = disputes.filter((dispute) => ["open", "under_review"].includes(dispute.status));
  const heldEscrowTotal = paymentsQuery.data?.summary.escrow_totals.held?.total || 0;
  const awaitingFunding = paymentsQuery.data?.summary.awaiting_funding_agreements || 0;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Platform overview"
        description="Monitor accounts, escrow payments, open care roles, and document verification from one place."
        actions={
          <>
            <Link to="/admin/payments" className="btn-secondary"><Wallet size={17} /> Payments &amp; escrow</Link>
            <Link to="/admin/document-requests" className="btn-primary"><FileCheck2 size={17} /> Review documents</Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Total users" value={users.length} hint="Careseekers, caretakers, and admins" icon={Users} tone="blue" />
        <StatCard label="Caretakers" value={caretakers.length} hint="Available care providers" icon={HeartHandshake} tone="violet" />
        <StatCard label="Careseekers" value={careseekers.length} hint="People posting care needs" icon={UserRound} tone="emerald" />
        <StatCard label="Documents waiting" value={pendingDocuments.length} hint="Pending manual review" icon={FileCheck2} tone="amber" />
        <StatCard label="Active disputes" value={activeDisputes.length} hint="Open or under review" icon={ShieldAlert} tone="rose" />
        <StatCard label="Escrow held" value={formatCurrency(heldEscrowTotal)} hint={`${awaitingFunding} awaiting funding`} icon={Wallet} tone="emerald" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Newest accounts</h2>
              <p className="mt-0.5 text-sm text-slate-500">The most recent people who joined the platform.</p>
            </div>
            <Link to="/admin/manage-user" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700">
              All users <ArrowRight size={15} />
            </Link>
          </div>

          {users.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">No accounts yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {users.slice(0, 6).map((user) => (
                <Link key={user.user_id} to={`/admin/view-user/${user.user_id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50">
                  <Avatar name={user.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <StatusBadge status={user.role} label={user.role} />
                  <span className="hidden text-xs text-slate-400 sm:block">{formatDate(user.joined_at)}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-semibold text-slate-900">Active disputes</h2>
                <p className="mt-0.5 text-sm text-slate-500">Raised by careseekers or caretakers.</p>
              </div>
              <Link to="/admin/disputes" className="text-sm font-semibold text-blue-600 hover:text-blue-700">Open</Link>
            </div>
            {activeDisputes.length === 0 ? (
              <div className="px-5 py-6 text-center text-sm text-slate-500">No active disputes.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeDisputes.slice(0, 4).map((dispute) => (
                  <Link key={dispute.dispute_id} to={`/disputes/${dispute.dispute_id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{dispute.vacancy_title}</p>
                      <p className="truncate text-xs text-slate-500">{dispute.category_label} · {dispute.opened_by_name}</p>
                    </div>
                    <StatusBadge status={dispute.status} label={dispute.status_label} />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-semibold text-slate-900">Document queue</h2>
                <p className="mt-0.5 text-sm text-slate-500">Oldest pending uploads.</p>
              </div>
              <Link to="/admin/document-requests" className="text-sm font-semibold text-blue-600 hover:text-blue-700">Open</Link>
            </div>
            {pendingDocuments.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <BadgeCheck className="mx-auto text-emerald-500" size={26} />
                <p className="mt-2 text-sm font-medium text-slate-700">All caught up</p>
                <p className="mt-1 text-xs text-slate-500">No documents are waiting for review.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingDocuments.slice(0, 5).map((item) => (
                  <div key={item.document.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.user.name}</p>
                      <p className="text-xs text-slate-500">{item.document.type.label}</p>
                    </div>
                    <StatusBadge status="pending" />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Briefcase size={19} /></span>
              <div>
                <p className="text-sm font-medium text-slate-500">Open care vacancies</p>
                <p className="text-2xl font-bold text-slate-900">{openVacancies.length}</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-500">Across {vacancies.length} total vacanc{vacancies.length === 1 ? "y" : "ies"} posted on the platform.</p>
          </section>

          <section className="rounded-2xl bg-slate-900 p-5 text-white">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-300">
              <ShieldCheck size={17} /> Admin checklist
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>Review pending identity documents promptly.</li>
              <li>Inspect new accounts for unusual roles or incomplete profiles.</li>
              <li>Keep verification decisions consistent and explain rejections.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
