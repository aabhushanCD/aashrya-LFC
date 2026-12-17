import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { AgreementActionResponse, AgreementDetail, AgreementListItem } from "@/features/agreements/types/agreement";

export const agreementService = {
  async list(): Promise<AgreementListItem[]> {
    const { data } = await axiosInstance.get<AgreementListItem[] | { results: AgreementListItem[] }>(API_PATHS.AGREEMENTS);
    return Array.isArray(data) ? data : data.results || [];
  },
  async get(id: string): Promise<AgreementDetail> {
    const { data } = await axiosInstance.get<AgreementDetail>(`agreement/${id}/`);
    return data;
  },
  async accept(id: string): Promise<AgreementActionResponse> {
    const { data } = await axiosInstance.post<AgreementActionResponse>(`agreement/${id}/accept/`);
    return data;
  },
  async requestCompletion(id: string): Promise<AgreementActionResponse> {
    const { data } = await axiosInstance.post<AgreementActionResponse>(`agreement/${id}/request-completion/`);
    return data;
  },
  async confirmCompletion(id: string): Promise<AgreementActionResponse> {
    const { data } = await axiosInstance.post<AgreementActionResponse>(`agreement/${id}/confirm-completion/`);
    return data;
  },
  async terminate(id: string, reason: string): Promise<AgreementActionResponse> {
    const { data } = await axiosInstance.post<AgreementActionResponse>(`agreement/${id}/terminate/`, { reason });
    return data;
  },
};
