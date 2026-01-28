import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import {
  LayoutDashboard,
  ClipboardList,
  Users,
  UserCheck,
  LogOut,
  HeartHandshake,
} from "lucide-react";

import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { FaHandsHelping } from "react-icons/fa";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

function AdminSidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const navLinkClasses = ({ isActive }) =>
    `flex items-center gap-3 p-2 rounded-md transition-all duration-200 ${
      isActive
        ? "bg-blue-100 text-blue-600 font-semibold"
        : "text-gray-600 hover:bg-gray-200 hover:text-gray-900"
    }`;

  const logoutHandler = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login");
    } catch (error) {
      toast.error("Failed to logout", error);
    }
  };

  return (
    <div className="flex">
      {/* Sidebar */}
      <div className="hidden lg:flex flex-col justify-between w-[240px] border-r bg-gray-100 p-5 fixed h-screen">
        {/* Top */}
        <div>
          <Link to="/admin/dashboard">
            <div className="flex items-center gap-2 text-2xl font-bold mb-8">
              <FaHandsHelping className="text-blue-600" />
              <div>
                <span className="text-gray-800">Care</span>
                <span className="text-blue-600">Admin</span>
              </div>
            </div>
          </Link>

          <div className="space-y-2">
            <NavLink to="" end className={navLinkClasses}>
              <LayoutDashboard size={20} />
              Dashboard
            </NavLink>

            <NavLink to="care-requests" className={navLinkClasses}>
              <ClipboardList size={20} />
              Care Requests
            </NavLink>

            <NavLink to="user-manage" className={navLinkClasses}>
              <UserCheck size={20} />
              Manage Users
            </NavLink>

            <NavLink to="care-seekers" className={navLinkClasses}>
              <Users size={20} />
              Care Seekers
            </NavLink>

            <NavLink to="services" className={navLinkClasses}>
              <HeartHandshake size={20} />
              Services
            </NavLink>
          </div>
        </div>

        {/* Bottom */}
        <div className="space-y-4">
          {/* Profile */}
          <NavLink to="/admin/profile" className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src="" />
              <AvatarFallback>
                {user?.name?.charAt(0).toUpperCase() || "A"}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
          </NavLink>

          {/* Logout */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full gap-2">
                <LogOut size={18} />
                Logout
              </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Logout Confirmation</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to logout from Care Admin Panel?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={logoutHandler}>
                  Logout
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 ml-[240px] p-6 bg-white min-h-screen">
        <Outlet />
      </div>
    </div>
  );
}

export default AdminSidebar;
