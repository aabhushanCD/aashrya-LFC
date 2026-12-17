import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { Dispute, DisputeAdminUpdatePayload, DisputeCreatePayload, DisputeUpdatePayload } from "@/features/disputes/types/dispute";

export interface DisputeFilters {
  status?: string;
  category?: string;
  priority?: string;
  agreement?: string;
}

export const disputeService = {
  async list(filters: DisputeFilters = {}): Promise<Dispute[]> {
    const { data } = await axiosInstance.get<Dispute[] | { results: Dispute[] }>(API_PATHS.DISPUTES, {
      params: filters,
    });
    return Array.isArray(data) ? data : data.results || [];
  },
  async get(id: string): Promise<Dispute> {
    const { data } = await axiosInstance.get<Dispute>(`${API_PATHS.DISPUTES}${id}/`);
    return data;
  },
  async create(payload: DisputeCreatePayload): Promise<Dispute> {
    const { data } = await axiosInstance.post<Dispute>(API_PATHS.DISPUTES, payload);
    return data;
  },
  async update(id: string, payload: DisputeUpdatePayload): Promise<Dispute> {
    const { data } = await axiosInstance.patch<Dispute>(`${API_PATHS.DISPUTES}${id}/`, payload);
    return data;
  },
  async withdraw(id: string): Promise<Dispute> {
    const { data } = await axiosInstance.post<Dispute>(`${API_PATHS.DISPUTES}${id}/withdraw/`);
    return data;
  },
  async adminUpdate(id: string, payload: DisputeAdminUpdatePayload): Promise<Dispute> {
    const { data } = await axiosInstance.patch<Dispute>(`${API_PATHS.DISPUTES}${id}/admin/`, payload);
    return data;
  },
};
