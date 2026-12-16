import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const vacancyService = {
  async list() {
    const { data } = await axiosInstance.get(API_PATHS.VACANCIES);
    return Array.isArray(data) ? data : data.results || [];
  },
  async get(id) {
    const { data } = await axiosInstance.get(`${API_PATHS.VACANCIES}${id}/`);
    return data;
  },
  async create(payload) {
    const { data } = await axiosInstance.post(API_PATHS.VACANCIES, payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await axiosInstance.patch(`${API_PATHS.VACANCIES}${id}/`, payload);
    return data;
  },
  async remove(id) {
    await axiosInstance.delete(`${API_PATHS.VACANCIES}${id}/`);
  },
};
