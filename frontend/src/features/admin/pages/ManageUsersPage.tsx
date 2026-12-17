import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, Users } from "lucide-react";
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/shared/components/ui";
import { adminService } from "@/features/admin/services/adminService";
import { formatDate, roleLabel } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

function ManageUsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const usersQuery = useQuery({ queryKey: ["admin-users"], queryFn: adminService.users });

  const users = useMemo(() => usersQuery.data?.users || [], [usersQuery.data]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.phone.toLowerCase().includes(term);
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesStatus = statusFilter === "all" || user.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  if (usersQuery.isLoading) return <LoadingState label="Loading users..." />;
  if (usersQuery.isError) {
    return <ErrorState message={getErrorMessage(usersQuery.error, "Users could not be loaded.")} onRetry={usersQuery.refetch} />;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Search and filter every account on Aashrya. Open a profile to review details."
      />

      <div className="card mb-6 grid gap-3 p-4 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search name, email, or phone"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search users"
          />
        </div>
        <select className="select" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter by role">
          <option value="all">All roles</option>
          <option value="careseeker">Careseekers</option>
          <option value="caretaker">Caretakers</option>
          <option value="admin">Admins</option>
        </select>
        <select className="select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by account status">
          <option value="all">All account statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-slate-500">
        Showing <span className="font-semibold text-slate-800">{filtered.length}</span> of {users.length} users
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users match these filters"
          description="Try a different search term or reset the role and status filters."
          action={
            <button type="button" className="btn-secondary" onClick={() => { setSearch(""); setRoleFilter("all"); setStatusFilter("all"); }}>
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">User</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-5 py-3 font-semibold">Role</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Joined</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((user) => (
                    <tr key={user.user_id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={user.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{user.name}</p>
                            <p className="text-xs capitalize text-slate-500">{roleLabel(user.role)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-700">{user.email}</p>
                        <p className="text-xs text-slate-500">{user.phone}</p>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={user.role} label={user.role} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={user.status} /></td>
                      <td className="px-5 py-3.5 text-slate-500">{formatDate(user.joined_at)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/admin/view-user/${user.user_id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700">
                          View <ArrowRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-3 md:hidden">
            {filtered.map((user) => (
              <Link key={user.user_id} to={`/admin/view-user/${user.user_id}`} className="card flex items-center gap-3 p-4">
                <Avatar name={user.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{user.name}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <StatusBadge status={user.role} label={user.role} />
                    <StatusBadge status={user.status} />
                  </div>
                </div>
                <ArrowRight size={17} className="shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ManageUsersPage;
