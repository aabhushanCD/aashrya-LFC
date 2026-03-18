import { useState, useEffect } from "react";
import { Briefcase, LogOut, Menu, X } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { NAVIGATION_MENU } from "../utils/data";
import ProfileDropdown from "./ProfileDropdown";
import { useAuth } from "../context/AuthContext";

const NavigationItem = ({ item, isCollapsed, isMobile, closeSidebar }) => {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path === "/careseeker"}
      onClick={() => isMobile && closeSidebar()}
      className={({ isActive }) =>
        `w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group
        ${
          isActive
            ? "bg-blue-50 text-blue-700 shadow-sm"
            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-5 w-5 shrink-0 ${
              isActive ? "text-blue-600" : "text-gray-500"
            }`}
          />
          {!isCollapsed && <span className="ml-3">{item.name}</span>}
        </>
      )}
    </NavLink>
  );
};

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileDropDownOpen, setProfileDropDownOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const navigate = useNavigate();
  const { logout } = useAuth();

  // Handle responsive
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300
        ${
          isMobile
            ? sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full"
            : "translate-x-0"
        }
        w-64 bg-white border-r border-gray-200`}
      >
        {/* Logo */}
        <div className="flex items-center h-16 border-b border-gray-200 pl-6">
          <NavLink className="flex items-center space-x-3" to="/">
            <div className="h-8 w-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <Briefcase className="h-5 w-5 text-white" />
            </div>
            <span className="text-gray-900 font-bold text-xl">Aashram</span>
          </NavLink>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {NAVIGATION_MENU.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              isCollapsed={false}
              isMobile={isMobile}
              closeSidebar={() => setSidebarOpen(false)}
            />
          ))}
        </nav>

        {/* Logout */}
        <div className="absolute bottom-4 left-4 right-4">
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg text-gray-600 hover:bg-gray-50 transition"
          >
            <LogOut className="h-5 w-5 text-gray-500" />
            <span className="ml-3">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col ml-0 md:ml-64">
        {/* Navbar */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            {isMobile && (
              <button
                onClick={toggleSidebar}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5 text-gray-600" />
                ) : (
                  <Menu className="h-5 w-5 text-gray-600" />
                )}
              </button>
            )}

            <div>
              <h1 className="text-base font-semibold text-gray-900">
                Welcome Back 👋
              </h1>
              <p className="text-sm text-gray-500 hidden sm:block">
                Manage your care requests and activities.
              </p>
            </div>
          </div>

          {/* Profile */}
          <ProfileDropdown
            isOpen={profileDropDownOpen}
            onToggle={(e) => {
              e.stopPropagation();
              setProfileDropDownOpen(!profileDropDownOpen);
            }}
          />
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
