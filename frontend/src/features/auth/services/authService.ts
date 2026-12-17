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

  async verifyEmail(token: string): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(API_PATHS.AUTH.VERIFY_EMAIL, {
      token,
    });
    return response.data;
  },

  async resendVerification(email: string): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(
      API_PATHS.AUTH.RESEND_VERIFICATION,
      { email },
    );
    return response.data;
  },

  async requestPasswordReset(email: string): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(
      API_PATHS.AUTH.PASSWORD_RESET,
      { email },
    );
    return response.data;
  },

  async confirmPasswordReset(payload: {
    uid: string;
    token: string;
    new_password: string;
  }): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(
      API_PATHS.AUTH.PASSWORD_RESET_CONFIRM,
      payload,
    );
    return response.data;
  },

  async changePassword(payload: {
    current_password: string;
    new_password: string;
  }): Promise<MessageResponse> {
    const response = await axiosInstance.post<MessageResponse>(
      API_PATHS.AUTH.CHANGE_PASSWORD,
      payload,
    );
    return response.data;
  },
};
