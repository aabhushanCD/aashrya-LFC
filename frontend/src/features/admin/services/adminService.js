import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const adminService = {
  async users() {
    const { data } = await axiosInstance.get(API_PATHS.ADMIN.USERS);
    return data;
  },
  async user(id) {
    const { data } = await axiosInstance.get(`${API_PATHS.ADMIN.USER}${id}/`);
    return data.data;
  },
  async pendingDocuments() {
    const { data } = await axiosInstance.get(API_PATHS.ADMIN.PENDING_DOCUMENTS);
    return data.documents || [];
  },
  async verifyDocument(id, status, rejectionReason = "") {
    const { data } = await axiosInstance.patch(
      `${API_PATHS.ADMIN.VERIFY_DOCUMENT}${id}/verify/`,
      { status, rejection_reason: rejectionReason },
    );
    return data;
  },
};
