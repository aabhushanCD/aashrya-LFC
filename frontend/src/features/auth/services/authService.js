import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const authService = {
  login: async (data) => {
    const response = await axiosInstance.post(API_PATHS.AUTH.LOGIN, data);
    return response.data;
  },

  register: async (data) => {
    const response = await axiosInstance.post(API_PATHS.AUTH.REGISTER, data);
    return response.data;
  },

  logout: async () => {
    const response = await axiosInstance.post(API_PATHS.AUTH.LOGOUT);
    return response.data;
  },

  getMe: async () => {
    const response = await axiosInstance.get(API_PATHS.AUTH.ME);
    return response.data;
  },
};
