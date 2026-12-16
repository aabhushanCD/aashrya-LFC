import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const applicationService = {
  async apply(vacancyId, message = "") {
    const { data } = await axiosInstance.post(API_PATHS.APPLICATIONS.APPLY, {
      vacancy: vacancyId,
      message,
    });
    return data;
  },
  async mine() {
    const { data } = await axiosInstance.get(API_PATHS.APPLICATIONS.MINE);
    return Array.isArray(data) ? data : data.results || [];
  },
  async forMyVacancies(vacancyId) {
    const { data } = await axiosInstance.get(API_PATHS.APPLICATIONS.FOR_MY_VACANCIES, {
      params: vacancyId ? { vacancy: vacancyId } : undefined,
    });
    return Array.isArray(data) ? data : data.results || [];
  },
  async accept(id, payload) {
    const { data } = await axiosInstance.post(`application/${id}/accept/`, payload);
    return data;
  },
  async reject(id) {
    const { data } = await axiosInstance.post(`application/${id}/reject/`);
    return data;
  },
  async remove(id) {
    await axiosInstance.delete(`application/${id}/delete/`);
  },
};
