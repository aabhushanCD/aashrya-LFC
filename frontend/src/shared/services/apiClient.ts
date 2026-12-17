import axios, { type InternalAxiosRequestConfig } from "axios";
import { API_BASE } from "./apiEndpoints";

const axiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE}auth/refresh/`, {}, { withCredentials: true })
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const original = error.config as RetryableConfig | undefined;
    if (error.response?.status !== 401 || !original) {
      return Promise.reject(error);
    }

    const url = original.url || "";
    if (url.includes("auth/login/") || url.includes("auth/register/")) {
      return Promise.reject(error);
    }

    const isRefreshOrLogout =
      url.includes("auth/refresh/") || url.includes("auth/logout/");

    if (!original._retry && !isRefreshOrLogout) {
      original._retry = true;
      try {
        await refreshSession();
        return axiosInstance(original);
      } catch {
        // Refresh failed; fall through to clearing the session.
      }
    }

    window.dispatchEvent(new Event("auth:expired"));
    return Promise.reject(error);
  },
);

export default axiosInstance;
