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
    <div className="min-h-screen bg-background text-foreground">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-card transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Heart size={18} fill="currentColor" />
            </span>
            <span>
              <span className="block text-lg font-bold leading-none text-foreground">Aashrya</span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Care marketplace
              </span>
            </span>
          </NavLink>
          <button
            type="button"
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-4 pt-5">
          <div className="rounded-xl bg-primary/10 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              Signed in as
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">{roleLabel(role)}</p>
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

        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <Avatar name={user?.name} size="sm" src={user?.avatar_url} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.phone}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-xl p-2 text-muted-foreground hover:bg-muted lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <p className="text-sm font-semibold text-foreground">{activeLabel}</p>
              <p className="hidden text-xs text-muted-foreground sm:block">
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
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2 text-sm hover:bg-muted"
                aria-expanded={menuOpen}
              >
                <Avatar name={user?.name} size="sm" src={user?.avatar_url} />
                <span className="hidden max-w-32 truncate font-medium text-foreground sm:block">
                  {user?.name}
                </span>
                <ChevronDown size={16} className="text-muted-foreground" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-60 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-foreground">{user?.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                    <div className="my-1 border-t border-border" />
                    <Link
                      to={`/users/${user?.id}`}
                      onClick={closeNavigation}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <UserRound size={16} /> View my profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => { closeNavigation(); handleLogout(); }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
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
