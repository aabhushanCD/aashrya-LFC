import React from "react";
import { Navigate, Outlet } from "react-router";
import Layout from "../../layouts/Layout";

const ProtectedRoute = () => {
  const isAuthenticated = false;
  const loading = false;

  if (loading) {
    return <div>Loading...</div>;
  }

  return isAuthenticated ? (
    <Layout>
      <Outlet />
    </Layout>
  ) : (
    <Navigate to="/sign-in" replace />
  );
};

export default ProtectedRoute;
