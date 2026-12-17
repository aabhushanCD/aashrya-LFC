import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type {
  AdminUserAction,
  AdminUserDetail,
  AdminUsersResponse,
  AgreementTemplateItem,
  AgreementTemplatePayload,
} from "@/features/admin/types/admin";
import type { DocumentStatus, PendingDocumentItem } from "@/features/documents/types/document";

interface VerifyDocumentResponse {
  success: boolean;
  document_id: string;
  status: DocumentStatus;
}

export const adminService = {
  async users(): Promise<AdminUsersResponse> {
    const { data } = await axiosInstance.get<AdminUsersResponse>(API_PATHS.ADMIN.USERS);
    return data;
  },
  async user(id: string | number): Promise<AdminUserDetail> {
    const { data } = await axiosInstance.get<{ data: AdminUserDetail }>(`${API_PATHS.ADMIN.USER}${id}/`);
    return data.data;
  },
  async updateUserAction(
    id: string | number,
    action: AdminUserAction,
  ): Promise<{ message: string; data: AdminUserDetail }> {
    const { data } = await axiosInstance.patch<{ message: string; data: AdminUserDetail }>(
      `${API_PATHS.ADMIN.USER}${id}/`,
      { action },
    );
    return data;
  },
  async templates(): Promise<AgreementTemplateItem[]> {
    const { data } = await axiosInstance.get<AgreementTemplateItem[]>(API_PATHS.ADMIN.TEMPLATES);
    return data;
  },
  async createTemplate(payload: AgreementTemplatePayload): Promise<AgreementTemplateItem> {
    const { data } = await axiosInstance.post<AgreementTemplateItem>(API_PATHS.ADMIN.TEMPLATES, payload);
    return data;
  },
  async updateTemplate(
    id: string,
    payload: Partial<AgreementTemplatePayload>,
  ): Promise<AgreementTemplateItem> {
    const { data } = await axiosInstance.patch<AgreementTemplateItem>(
      `${API_PATHS.ADMIN.TEMPLATES}${id}/`,
      payload,
    );
    return data;
  },
  async deleteTemplate(id: string): Promise<void> {
    await axiosInstance.delete(`${API_PATHS.ADMIN.TEMPLATES}${id}/`);
  },
  async pendingDocuments(): Promise<PendingDocumentItem[]> {
    const { data } = await axiosInstance.get<{ documents: PendingDocumentItem[] }>(
      API_PATHS.ADMIN.PENDING_DOCUMENTS,
    );
    return data.documents || [];
  },
  async verifyDocument(
    id: string,
    status: "approved" | "rejected",
    rejectionReason = "",
  ): Promise<VerifyDocumentResponse> {
    const { data } = await axiosInstance.patch<VerifyDocumentResponse>(
      `${API_PATHS.ADMIN.VERIFY_DOCUMENT}${id}/verify/`,
      { status, rejection_reason: rejectionReason },
    );
    return data;
  },
};
