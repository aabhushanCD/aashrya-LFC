import React from "react";
import Logo from "../components/Logo";

const SignIn = () => {
  return (
    <div className="">
      <div className="flex justify-center mb-8">
        <Logo />
      </div>
      <div className="flex flex-col items-center space-y-2">
        <h1>Sign In</h1>
        <span>Enter your credentials to access your acccount</span>
      </div>
    </div>
  );
};

export default SignIn;
