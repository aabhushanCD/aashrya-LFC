import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { AuthUser, LoginCredentials, LoginResponse, MessageResponse, RegisterPayload } from "@/features/auth/types/auth";

export const authService = {
  async login(data: LoginCredentials): Promise<LoginResponse> {
    const response = await axiosInstance.post<LoginResponse>(API_PATHS.AUTH.LOGIN, data);
    return response.data;
  },

  async register(data: RegisterPayload): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(API_PATHS.AUTH.REGISTER, data);
    return response.data;
  },

  async logout(): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(API_PATHS.AUTH.LOGOUT);
    return response.data;
  },

  async getMe(): Promise<AuthUser> {
    const response = await axiosInstance.get<AuthUser>(API_PATHS.AUTH.ME);
    return response.data;
  },
};
