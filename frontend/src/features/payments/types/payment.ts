import type { NumericValue } from "@/shared/types/api";

export type PaymentStatus = "initiated" | "pending" | "completed" | "failed" | "refunded";
export type EscrowStatus = "pending" | "held" | "released" | "refunded" | "disputed" | "cancelled";

export interface PaymentMethodOption {
  code: string;
  label: string;
}

export interface PaymentGatewayOption {
  code: string;
  name: string;
  configured: boolean;
  methods: PaymentMethodOption[];
}

export interface EscrowInfo {
  escrow_id: string;
  agreement: string;
  total_amount: NumericValue;
  platform_fee: NumericValue;
  escrow_status: EscrowStatus;
}

export interface Payment {
  payment_id: string;
  escrow: string;
  agreement_id: string;
  gateway: string;
  payment_method: string;
  amount: NumericValue;
  status: PaymentStatus;
  provider_payment_id: string;
  provider_reference: string;
  failure_reason: string;
  paid_at: string | null;
  release_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgreementPaymentOverview {
  escrow: EscrowInfo | null;
  payments: Payment[];
}

export interface InitiatePaymentPayload {
  agreement_id: string;
  gateway: string;
  method: string;
  return_url: string;
  cancel_url?: string;
}

export interface InitiatePaymentResponse {
  payment: Payment;
  redirect_url: string;
  form_url: string;
  form_fields: Record<string, string>;
}

export interface AdminEscrowRow {
  escrow: EscrowInfo;
  agreement_id: string;
  vacancy_title: string;
  agreement_status: string;
  agreement_status_label: string;
  careseeker_id: number;
  careseeker_name: string;
  caretaker_id: number;
  caretaker_name: string;
  agreement_created_at: string;
  latest_payment: Payment | null;
  payments: Payment[];
}

export interface AdminPaymentOverview {
  summary: {
    escrow_totals: Record<string, { count: number; total: string }>;
    payment_status_counts: Record<string, number>;
    awaiting_funding_agreements: number;
    active_agreements: number;
    completed_agreements: number;
  };
  escrows: AdminEscrowRow[];
}

export interface AdminPaymentFilters {
  escrow_status?: string;
  agreement_status?: string;
  gateway?: string;
  search?: string;
}
