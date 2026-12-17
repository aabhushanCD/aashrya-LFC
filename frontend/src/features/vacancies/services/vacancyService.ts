import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { Vacancy, VacancyPayload } from "@/features/vacancies/types/vacancy";

export const vacancyService = {
  async list(): Promise<Vacancy[]> {
    const { data } = await axiosInstance.get<Vacancy[] | { results: Vacancy[] }>(API_PATHS.VACANCIES);
    return Array.isArray(data) ? data : data.results || [];
  },
  async get(id: string | number): Promise<Vacancy> {
    const { data } = await axiosInstance.get<Vacancy>(`${API_PATHS.VACANCIES}${id}/`);
    return data;
  },
  async create(payload: VacancyPayload): Promise<Vacancy> {
    const { data } = await axiosInstance.post<Vacancy>(API_PATHS.VACANCIES, payload);
    return data;
  },
  async update(id: string | number, payload: Partial<VacancyPayload>): Promise<Vacancy> {
    const { data } = await axiosInstance.patch<Vacancy>(`${API_PATHS.VACANCIES}${id}/`, payload);
    return data;
  },
  async remove(id: string | number): Promise<void> {
    await axiosInstance.delete(`${API_PATHS.VACANCIES}${id}/`);
  },
};
