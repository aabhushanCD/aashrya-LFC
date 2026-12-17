import { useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Heart, LogOut, Menu, UserRound, X } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { Avatar } from "@/shared/components/ui";
import { ROLE_NAVIGATION } from "@/shared/constants/navigation";
import NotificationBell from "@/features/notifications/components/NotificationBell";
import { roleLabel } from "@/shared/utils/format";

function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const role = user?.role || "careseeker";
  const navigation = ROLE_NAVIGATION[role] || ROLE_NAVIGATION.careseeker;

  const activeLabel = useMemo(() => {
    const sorted = [...navigation].sort((a, b) => b.to.length - a.to.length);
    return (
      sorted.find((item) =>
        item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
      )?.label || (location.pathname.startsWith("/users/") ? "User profile" : "Dashboard")
    );
  }, [location.pathname, navigation]);

  const closeNavigation = () => {
    setSidebarOpen(false);
    setMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Heart size={18} fill="currentColor" />
            </span>
            <span>
              <span className="block text-lg font-bold leading-none text-slate-900">Aashrya</span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Care marketplace
              </span>
            </span>
          </NavLink>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-4 pt-5">
          <div className="rounded-xl bg-blue-50 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-500">
              Signed in as
            </p>
            <p className="mt-0.5 text-sm font-semibold text-blue-900">{roleLabel(role)}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeNavigation}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "nav-item-active" : ""}`
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <Avatar name={user?.name} size="sm" src={user?.avatar_url} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.phone}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <p className="text-sm font-semibold text-slate-900">{activeLabel}</p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Welcome back, {user?.name?.split(" ")[0]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm hover:bg-slate-50"
                aria-expanded={menuOpen}
              >
                <Avatar name={user?.name} size="sm" src={user?.avatar_url} />
                <span className="hidden max-w-32 truncate font-medium text-slate-700 sm:block">
                  {user?.name}
                </span>
                <ChevronDown size={16} className="text-slate-400" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                      <p className="truncate text-xs text-slate-500">{user?.email}</p>
                    </div>
                    <div className="my-1 border-t border-slate-100" />
                    <Link
                      to={`/users/${user?.id}`}
                      onClick={closeNavigation}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <UserRound size={16} /> View my profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => { closeNavigation(); handleLogout(); }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
