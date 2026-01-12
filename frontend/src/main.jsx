import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthContextProvider } from "./store/AuthContex";
// import { AuthContextProvider } from "./store/authContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthContextProvider>
      <ToastContainer position="bottom-right" autoClose={3000} theme="light" />
      <App />
    </AuthContextProvider>
  </StrictMode>
);
