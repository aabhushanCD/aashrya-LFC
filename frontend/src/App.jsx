import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Landing from "./pages/Landing";
import SignIn from "./pages/auth/SignIn";
import SignUp from "./pages/auth/SignUp";
import ProtectedRoute from "./routes/ProtectedRoute";
import CareTakerDashboard from "./pages/caretaker/CareTakerDashboard";
import CareRequestDetails from "./pages/caretaker/CareRequestDetails";
import CareSeekerDashboard from "./pages/careseeker/CareSeekerDashboard";
import CareRequestForm from "./pages/careseeker/CareRequestForm";
import ManageCareRequest from "./pages/careseeker/ManageCareRequest";
import ApplicationViewer from "./pages/careseeker/ApplicationViewer";
import CreatePost from "./pages/careseeker/CreatePost";
import AdminDashboard from "./pages/admin/pages/AdminDashboard";
import AdminSidebar from "./pages/admin/AdminLayout";
import UserRequestContainer from "./pages/admin/pages/DocumentVerificationPage";

import UserList from "./pages/admin/pages/ManageUser";
import DashboardLayout from "./layouts/DashboardLayout";
import Profile from "./pages/caretaker/components/Proile";
import AdminUserProfile from "./pages/admin/components/IndividualProfile";

const App = () => {
  return (
    <Router>
      <Routes>
        {/*Public*/}
        <Route path="/" element={<Landing />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/find-careseekers" element={<CareTakerDashboard />} />

        <Route path="/care-request/:id" element={<CareRequestDetails />} />

        {/*Protected*/}
        <Route
          path="/careseeker"
          element={
            <ProtectedRoute requiredRole="careseeker">
              <CareSeekerDashboard />
            </ProtectedRoute>
          }
        >
          <Route path="post-care-request" element={<CareRequestForm />} />
          <Route path="manage-care-request" element={<ManageCareRequest />} />
          <Route path="applicants" element={<ApplicationViewer />} />
          <Route path="post-create" element={<CreatePost />} />
        </Route>

        <Route path="/caretaker">
          <Route path="profile" element={<Profile />} />
        </Route>
        {/* ________________Admin______________________ */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminSidebar />
            </ProtectedRoute>
          }
        >
          <Route path="view-user/:id" element={<AdminUserProfile />} />
          <Route index element={<AdminDashboard />} />
          <Route path="document-requests" element={<UserRequestContainer />} />
          <Route path="manage-user" element={<UserList />} />
        </Route>
        {/* ================= FALLBACK ================= */}
        {/* <Route path="*" element={<Navigate to="/" replace />} /> */}
      </Routes>
    </Router>
  );
};

export default App;
