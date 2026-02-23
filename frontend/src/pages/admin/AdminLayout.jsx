import { Outlet } from "react-router-dom";
import NavBar from "./components/NavBar";

function AdminSidebar() {
  return (
    <div className="flex">
      {/* Sidebar */}
      <NavBar />

      {/* Main Content */}
      <div className="flex-1 ml-60 p-6 bg-white min-h-screen">
        <Outlet />
      </div>
    </div>
  );
}

export default AdminSidebar;
