import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const agreementService = {
  async list() {
    const { data } = await axiosInstance.get(API_PATHS.AGREEMENTS);
    return Array.isArray(data) ? data : data.results || [];
  },
  async get(id) {
    const { data } = await axiosInstance.get(`agreement/${id}/`);
    return data;
  },
  async accept(id) {
    const { data } = await axiosInstance.post(`agreement/${id}/accept/`);
    return data;
  },
  async requestCompletion(id) {
    const { data } = await axiosInstance.post(`agreement/${id}/request-completion/`);
    return data;
  },
  async confirmCompletion(id) {
    const { data } = await axiosInstance.post(`agreement/${id}/confirm-completion/`);
    return data;
  },
  async terminate(id, reason) {
    const { data } = await axiosInstance.post(`agreement/${id}/terminate/`, { reason });
    return data;
  },
};
