import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router";
import SignIn from "./pages/auth/SignIn";
import SignUp from "./pages/auth/SignUp";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import { useAuth } from "./store/AuthContex";
import Landing from "./pages/Landing";
import CareTakerDashboard from "./pages/careseeker/CareTakerDashboard";
import AuthLayout from "./layouts/auth/AuthLayout";
const App = () => {
  /*  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Loading...</p>
      </div>
    );
  } */

  return (
    <Router>
      <Routes>
        {/* <Route
          path="/"
          element={
            currentUser ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/sign-in" replace />
            )
          }
        /> */}
        {/*Public Routes*/}
        <Route path="/" element={<Landing />} />
        {/* <Route path="/careseeker" element={<Dashboard />}  */}
        <Route element={<AuthLayout />}>
          <Route path="/sign-up" element={<SignUp />} />
          <Route path="/sign-in" element={<SignIn />} />
        </Route>
        {/*Protected Routes*/}
        <Route element={<ProtectedRoute />}>
          <Route path="/caretaker" element={<CareTakerDashboard />} />
        </Route>
      </Routes>
    </Router>
  );
};

export default App;
