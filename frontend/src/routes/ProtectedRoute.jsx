import React from "react";
import { Outlet } from "react-router";

const ProtectedRoute = ({ requiredRole }) => {
  return <Outlet />;
};

export default ProtectedRoute;
