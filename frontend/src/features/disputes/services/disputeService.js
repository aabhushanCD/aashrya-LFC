import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const disputeService = {
  async list(filters = {}) {
    const { data } = await axiosInstance.get(API_PATHS.DISPUTES, { params: filters });
    return Array.isArray(data) ? data : data.results || [];
  },
  async get(id) {
    const { data } = await axiosInstance.get(`${API_PATHS.DISPUTES}${id}/`);
    return data;
  },
  async create(payload) {
    const { data } = await axiosInstance.post(API_PATHS.DISPUTES, payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await axiosInstance.patch(`${API_PATHS.DISPUTES}${id}/`, payload);
    return data;
  },
  async withdraw(id) {
    const { data } = await axiosInstance.post(`${API_PATHS.DISPUTES}${id}/withdraw/`);
    return data;
  },
  async adminUpdate(id, payload) {
    const { data } = await axiosInstance.patch(`${API_PATHS.DISPUTES}${id}/admin/`, payload);
    return data;
  },
};
