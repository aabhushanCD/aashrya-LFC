import type { Dispute } from "@/features/disputes/types/dispute";
import type { NumericValue } from "@/shared/types/api";

export type AgreementStatus =
  | "pending"
  | "awaiting_payment"
  | "active"
  | "completion_requested"
  | "completed"
  | "terminated";

export interface AgreementListItem {
  agreement_id: string;
  application: number | null;
  vacancy_id: number;
  vacancy_title: string;
  vacancy_location: string;
  caretaker_user_id: number;
  caretaker_name: string;
  careseeker: number;
  careseeker_name: string;
  agreed_price: NumericValue;
  start_date: string | null;
  end_date: string | null;
  work_schedule: string;
  caretaker_accepted: boolean;
  agreement_status: AgreementStatus;
  status_label: string;
  open_disputes: number;
  created_at: string;
}

export interface AgreementDetail extends AgreementListItem {
  template: string | null;
  final_text: string;
  tasks: string;
  special_terms: string;
  accepted_at: string | null;
  completion_requested_at: string | null;
  completed_at: string | null;
  terminated_at: string | null;
  termination_reason: string;
  disputes: Dispute[];
}

export interface AgreementActionResponse {
  message: string;
  agreement: AgreementDetail;
}
