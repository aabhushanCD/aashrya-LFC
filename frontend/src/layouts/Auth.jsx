import React from "react";
import { Outlet } from "react-router";
import Card from "../components/Card";
import Logo from "../components/Logo";

const Auth = () => {
  return (
    <div className="min-h-screen flex justify-center items-center">
      <Card className="">
        <Outlet />
      </Card>
    </div>
  );
};

export default Auth;
