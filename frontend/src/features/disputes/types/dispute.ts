import type { NumericValue } from "@/shared/types/api";

export type DisputeStatus = "open" | "under_review" | "resolved" | "closed";
export type DisputeCategory = "payment" | "care_quality" | "safety" | "schedule" | "conduct" | "other";
export type DisputePriority = "low" | "medium" | "high";

export interface Dispute {
  dispute_id: string;
  agreement: string;
  agreement_status: string;
  agreed_price: NumericValue;
  vacancy_id: number;
  vacancy_title: string;
  caretaker_user_id: number;
  caretaker_name: string;
  careseeker_id: number;
  careseeker_name: string;
  opened_by: number | null;
  opened_by_name: string | null;
  category: DisputeCategory;
  category_label: string;
  priority: DisputePriority;
  priority_label: string;
  issue_description: string;
  status: DisputeStatus;
  status_label: string;
  resolution: string | null;
  resolved_by: number | null;
  resolved_by_name: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DisputeCreatePayload {
  agreement_id: string;
  category: DisputeCategory;
  priority: DisputePriority;
  issue_description: string;
}

export type DisputeUpdatePayload = Partial<Pick<DisputeCreatePayload, "category" | "priority" | "issue_description">>;

export interface DisputeAdminUpdatePayload {
  status: "under_review" | "resolved" | "closed";
  resolution?: string;
}
