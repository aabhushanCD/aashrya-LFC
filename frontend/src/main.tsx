import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import "./index.css";
import App from "./app/App";
import ErrorBoundary from "./app/ErrorBoundary";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from "./features/auth/context/AuthContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "./features/settings/context/ThemeContext";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element #root not found");

const root = createRoot(rootElement);
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
});

function ThemedToastContainer() {
  const { resolvedMode } = useTheme();
  return <ToastContainer position="bottom-right" autoClose={3000} theme={resolvedMode} />;
}

root.render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <ThemedToastContainer />
            <App />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
