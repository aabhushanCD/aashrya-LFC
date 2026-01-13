import React from "react";
import { Navigate, Outlet } from "react-router";
import Layout from "../../layouts/Layout";
import { useAuth } from "../../store/AuthContex";

const ProtectedRoute = () => {
  /*  const { currentUser } = useAuth();
  const loading = false;

  if (loading) {
    return <div>Loading...</div>;
  } */

  /*  return currentUser ? (
    <Layout>
      <Outlet />
    </Layout>
  ) : (
    <Navigate to="/sign-in" replace />
  ); */
  return <Outlet />;
};

export default ProtectedRoute;
