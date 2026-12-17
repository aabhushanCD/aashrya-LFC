import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type {
  AdminPaymentFilters,
  AdminPaymentOverview,
  AdminPayoutsOverview,
  AgreementPaymentOverview,
  CaretakerEarningsOverview,
  InitiatePaymentPayload,
  InitiatePaymentResponse,
  Payment,
  PaymentGatewayOption,
  PayoutProcessPayload,
  PayoutRequestItem,
  PayoutRequestPayload,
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
  async earnings(): Promise<CaretakerEarningsOverview> {
    const { data } = await axiosInstance.get<CaretakerEarningsOverview>(API_PATHS.PAYMENTS.EARNINGS);
    return data;
  },
  async requestPayout(payload: PayoutRequestPayload): Promise<PayoutRequestItem> {
    const { data } = await axiosInstance.post<PayoutRequestItem>(
      API_PATHS.PAYMENTS.PAYOUTS,
      payload,
    );
    return data;
  },
  async adminPayouts(filters?: { status?: string; method?: string; search?: string }): Promise<AdminPayoutsOverview> {
    const params = Object.fromEntries(
      Object.entries(filters || {}).filter(([, value]) => value !== "" && value !== undefined),
    );
    const { data } = await axiosInstance.get<AdminPayoutsOverview>(
      API_PATHS.PAYMENTS.ADMIN_PAYOUTS,
      { params },
    );
    return data;
  },
  async updatePayout(payoutId: string, payload: PayoutProcessPayload): Promise<PayoutRequestItem> {
    const { data } = await axiosInstance.patch<PayoutRequestItem>(
      `${API_PATHS.PAYMENTS.ADMIN_PAYOUTS}${payoutId}/`,
      payload,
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
