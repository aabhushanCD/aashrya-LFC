import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const locationService = {
  async resolve(latitude, longitude) {
    const { data } = await axiosInstance.get(API_PATHS.LOCATION.RESOLVE, {
      params: { latitude, longitude },
    });
    return data;
  },
  async save(payload) {
    const { data } = await axiosInstance.post(API_PATHS.LOCATION.SET, payload);
    return data;
  },
};
