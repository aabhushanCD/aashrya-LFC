import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";

export const profileService = {
  async me() {
    const { data } = await axiosInstance.get(API_PATHS.PROFILE.ME);
    return data;
  },
  async byId(userId) {
    const { data } = await axiosInstance.get(`profile/${userId}/`);
    return data;
  },
  async update(payload) {
    const { data } = await axiosInstance.put(API_PATHS.PROFILE.UPDATE, payload);
    return data;
  },
  async documents() {
    const { data } = await axiosInstance.get(API_PATHS.DOCUMENTS.MINE);
    return data.documents || [];
  },
  async uploadDocument(documentType, file) {
    const form = new FormData();
    form.append("document_type", documentType);
    form.append("file", file);
    const { data } = await axiosInstance.post(API_PATHS.DOCUMENTS.UPLOAD, form);
    return data;
  },
  async reuploadDocument(documentType, file) {
    const form = new FormData();
    form.append("document_type", documentType);
    form.append("file", file);
    const { data } = await axiosInstance.put(API_PATHS.DOCUMENTS.REUPLOAD, form);
    return data;
  },
  async deleteDocument(documentId) {
    const { data } = await axiosInstance.delete(
      `${API_PATHS.DOCUMENTS.DELETE}${documentId}/`,
    );
    return data;
  },
};
