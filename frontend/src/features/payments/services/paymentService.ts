import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type {
  AdminPaymentFilters,
  AdminPaymentOverview,
  AgreementPaymentOverview,
  InitiatePaymentPayload,
  InitiatePaymentResponse,
  Payment,
  PaymentGatewayOption,
} from "@/features/payments/types/payment";

export const paymentService = {
  async gateways(): Promise<PaymentGatewayOption[]> {
    const { data } = await axiosInstance.get<PaymentGatewayOption[]>(API_PATHS.PAYMENTS.GATEWAYS);
    return data;
  },
  async overview(agreementId: string): Promise<AgreementPaymentOverview> {
    const { data } = await axiosInstance.get<AgreementPaymentOverview>(
      `${API_PATHS.PAYMENTS.AGREEMENT}${agreementId}/`,
    );
    return data;
  },
  async adminOverview(filters?: AdminPaymentFilters): Promise<AdminPaymentOverview> {
    const params = Object.fromEntries(
      Object.entries(filters || {}).filter(([, value]) => value !== "" && value !== undefined),
    );
    const { data } = await axiosInstance.get<AdminPaymentOverview>(
      API_PATHS.PAYMENTS.ADMIN_OVERVIEW,
      { params },
    );
    return data;
  },
  async initiate(payload: InitiatePaymentPayload): Promise<InitiatePaymentResponse> {
    const { data } = await axiosInstance.post<InitiatePaymentResponse>(
      API_PATHS.PAYMENTS.INITIATE,
      payload,
    );
    return data;
  },
  async verify(paymentId: string, data: Record<string, string> = {}): Promise<Payment> {
    const response = await axiosInstance.post<Payment>(
      `${API_PATHS.PAYMENTS.BASE}${paymentId}/verify/`,
      data,
    );
    return response.data;
  },
  async release(paymentId: string): Promise<{ message: string; payment: Payment; escrow: AgreementPaymentOverview["escrow"] }> {
    const { data } = await axiosInstance.post(`${API_PATHS.PAYMENTS.BASE}${paymentId}/release/`);
    return data;
  },
  async refund(paymentId: string, reason = ""): Promise<{ message: string; payment: Payment; escrow: AgreementPaymentOverview["escrow"] }> {
    const { data } = await axiosInstance.post(`${API_PATHS.PAYMENTS.BASE}${paymentId}/refund/`, {
      reason,
    });
    return data;
  },
};
