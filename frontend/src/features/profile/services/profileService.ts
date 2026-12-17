import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { UserDocument } from "@/features/documents/types/document";
import type {
  AccountProfile,
  AvailabilitySlot,
  ProfileUpdatePayload,
  PublicProfile,
  UserProfile,
} from "@/features/profile/types/profile";

interface MyDocumentsResponse {
  count: number;
  documents: UserDocument[];
}

interface UploadDocumentResponse {
  success: boolean;
  message: string;
  document: {
    document_id: string;
    document_type: string;
    file_url: string;
    status: string;
  };
}

export const profileService = {
  async me(): Promise<AccountProfile> {
    const { data } = await axiosInstance.get<AccountProfile>(API_PATHS.PROFILE.ME);
    return data;
  },
  async byId(userId: string | number): Promise<PublicProfile> {
    const { data } = await axiosInstance.get<PublicProfile>(`profile/${userId}/`);
    return data;
  },
  async update(payload: ProfileUpdatePayload): Promise<{ message: string; profile: UserProfile }> {
    const { data } = await axiosInstance.put<{ message: string; profile: UserProfile }>(
      API_PATHS.PROFILE.UPDATE,
      payload,
    );
    return data;
  },
  async uploadAvatar(file: File): Promise<{ message: string; avatar_url: string }> {
    const form = new FormData();
    form.append("file", file);
    const { data } = await axiosInstance.post<{ message: string; avatar_url: string }>(
      API_PATHS.PROFILE.AVATAR,
      form,
    );
    return data;
  },
  async removeAvatar(): Promise<{ message: string; avatar_url: string }> {
    const { data } = await axiosInstance.delete<{ message: string; avatar_url: string }>(
      API_PATHS.PROFILE.AVATAR,
    );
    return data;
  },
  async availability(): Promise<AvailabilitySlot[]> {
    const { data } = await axiosInstance.get<AvailabilitySlot[]>(API_PATHS.PROFILE.AVAILABILITY);
    return data;
  },
  async updateAvailability(slots: AvailabilitySlot[]): Promise<AvailabilitySlot[]> {
    const { data } = await axiosInstance.put<AvailabilitySlot[]>(API_PATHS.PROFILE.AVAILABILITY, slots);
    return data;
  },
  async documents(): Promise<UserDocument[]> {
    const { data } = await axiosInstance.get<MyDocumentsResponse>(API_PATHS.DOCUMENTS.MINE);
    return data.documents || [];
  },
  async uploadDocument(documentType: string, file: File): Promise<UploadDocumentResponse> {
    const form = new FormData();
    form.append("document_type", documentType);
    form.append("file", file);
    const { data } = await axiosInstance.post<UploadDocumentResponse>(API_PATHS.DOCUMENTS.UPLOAD, form);
    return data;
  },
  async reuploadDocument(documentType: string, file: File): Promise<UploadDocumentResponse> {
    const form = new FormData();
    form.append("document_type", documentType);
    form.append("file", file);
    const { data } = await axiosInstance.put<UploadDocumentResponse>(API_PATHS.DOCUMENTS.REUPLOAD, form);
    return data;
  },
  async deleteDocument(documentId: string): Promise<{ success: boolean; message: string }> {
    const { data } = await axiosInstance.delete<{ success: boolean; message: string }>(
      `${API_PATHS.DOCUMENTS.DELETE}${documentId}/`,
    );
    return data;
  },
};
