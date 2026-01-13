import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router";
import SignIn from "./pages/auth/SignIn";
import SignUp from "./pages/auth/SignUp";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Dashboard from "./pages/careseeker/Dashboard";
import { useAuth } from "./store/AuthContex";
import Landing from "./pages/landing/Landing";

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
        <Route path="/careseeker" element={<Dashboard />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/sign-in" element={<SignIn />} />

        {/*Protected Routes*/}
        <Route element={<ProtectedRoute />}>
          <Route path="/caretaker" element={<Dashboard />} />
        </Route>
      </Routes>
    </Router>
  );
};

export default App;
