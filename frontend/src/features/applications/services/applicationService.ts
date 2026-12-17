import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { AcceptApplicationPayload, AcceptApplicationResponse, Application, ApplyPayload } from "@/features/applications/types/application";

export const applicationService = {
  async apply(vacancyId: number, message = ""): Promise<Application> {
    const payload: ApplyPayload = { vacancy: vacancyId, message };
    const { data } = await axiosInstance.post<Application>(API_PATHS.APPLICATIONS.APPLY, payload);
    return data;
  },
  async mine(): Promise<Application[]> {
    const { data } = await axiosInstance.get<Application[] | { results: Application[] }>(API_PATHS.APPLICATIONS.MINE);
    return Array.isArray(data) ? data : data.results || [];
  },
  async forMyVacancies(vacancyId?: number | string): Promise<Application[]> {
    const { data } = await axiosInstance.get<Application[] | { results: Application[] }>(
      API_PATHS.APPLICATIONS.FOR_MY_VACANCIES,
      { params: vacancyId ? { vacancy: vacancyId } : undefined },
    );
    return Array.isArray(data) ? data : data.results || [];
  },
  async accept(id: number, payload: AcceptApplicationPayload): Promise<AcceptApplicationResponse> {
    const { data } = await axiosInstance.post<AcceptApplicationResponse>(`application/${id}/accept/`, payload);
    return data;
  },
  async reject(id: number): Promise<{ message: string }> {
    const { data } = await axiosInstance.post<{ message: string }>(`application/${id}/reject/`);
    return data;
  },
  async remove(id: number): Promise<void> {
    await axiosInstance.delete(`application/${id}/delete/`);
  },
};
