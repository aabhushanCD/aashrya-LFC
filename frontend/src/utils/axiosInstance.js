import axios from "axios";
import { API_BASE } from "./apiPaths";

const axiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // VERY IMPORTANT (cookies)
  // headers: {
  //   "Content-Type": "application/json",
  // },
});

// Optional: global response interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn("Unauthorized – session expired");
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
