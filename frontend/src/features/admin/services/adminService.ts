import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { AdminUserDetail, AdminUsersResponse } from "@/features/admin/types/admin";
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
