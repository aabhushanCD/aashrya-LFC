import { ChevronDown } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";

const ProfileDropdown = ({ isOpen, onToggle, avatar, name, onLogout }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const handleLogout = async () => {
    try {
      await logout(); // clears user state and calls API
      navigate("/"); // redirect to landing page
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };
  return (
    <div className="relative">
      <button
        className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-50 transition-colors duration-200"
        onClick={onToggle}
      >
        {avatar ? (
          <img
            className="h-9 w-9 object-cover rounded-xl"
            src={avatar}
            alt="avatar"
          />
        ) : (
          <div className="h-8 w-8 bg-linear-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-semibold text-sm">
              {/* {name.charAt(0).toUpperCase()} */}
            </span>
          </div>
        )}
        <div className="hidden sm:block text-left">
          <p className="text-sm font-medium text-gray-900">{name}</p>
          <p className="text-xs text-gray-500">Careseeker</p>
        </div>
        <ChevronDown className="h-4 w-4 text-gray-400" />
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-900">{name}</p>
          </div>

          <div className="mt-2 pt-2">
            <a
              className="block px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              onClick={handleLogout}
            >
              Sign Out
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
