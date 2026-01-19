import axios from "axios";

const axiosInstance = axios.create({
  withCredentials: true, // VERY IMPORTANT (cookies)
  headers: {
    "Content-Type": "application/json",
  },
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
