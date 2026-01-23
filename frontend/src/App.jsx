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
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminSidebar from "./pages/admin/AdminSidebar";
import CareRequests from "./pages/admin/CareRequest";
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
        <Route element={<ProtectedRoute requiredRole="careseeker" />}>
          <Route
            path="/careseeker-dashboard"
            element={<CareSeekerDashboard />}
          />
          <Route path="/post-care-request" element={<CareRequestForm />} />
          <Route path="/manage-care-request" element={<ManageCareRequest />} />
          <Route path="/applicants" element={<ApplicationViewer />} />
          <Route path="/post-create" element={<CreatePost />} />
        </Route>
        {/* ================= FALLBACK ================= */}
        <Route path="*" element={<Navigate to="/" replace />} />

        {/* ________________Admin______________________ */}

        <Route path="/admin" element={<AdminSidebar />}>
          <Route index element={<AdminDashboard />} />
          <Route path="care-requests" element={<CareRequests />} />
          {/* <Route path="caregivers" element={<Caregivers />} />
          <Route path="care-seekers" element={<CareSeekers />} />
          <Route path="services" element={<Services />} /> */}
        </Route>
      </Routes>
    </Router>
  );
};

export default App;
