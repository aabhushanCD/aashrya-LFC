import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { ChatMessage } from "@/features/messages/types/message";

function threadUrl(agreementId: string): string {
  return `${API_PATHS.MESSAGES.AGREEMENT}${agreementId}/`;
}

export const messageService = {
  async thread(agreementId: string): Promise<ChatMessage[]> {
    const { data } = await axiosInstance.get<ChatMessage[]>(threadUrl(agreementId));
    return data;
  },
  async send(agreementId: string, content: string): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(threadUrl(agreementId), { content });
    return data;
  },
};
