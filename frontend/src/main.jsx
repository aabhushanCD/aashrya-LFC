import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router";

import Auth from "./layouts/Auth";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";

import "./index.css";

const Root = () => {
  return <Outlet />;
};

const router = createBrowserRouter([
  {
    path: "",
    Component: Root,
    children: [
      {
        path: "auth",
        Component: Auth,
        children: [
          {
            path: "sign-up",
            Component: SignUp,
          },
          {
            path: "sign-in",
            Component: SignIn,
          },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
