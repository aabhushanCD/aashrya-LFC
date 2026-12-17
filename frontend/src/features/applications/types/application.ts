import type { VerificationStatus } from "@/features/profile/types/profile";
import type { NumericValue } from "@/shared/types/api";

export type ApplicationStatus = "pending" | "accepted" | "rejected";

export interface CaretakerDetails {
  experience_years: number;
  certifications: string | null;
  bio: string | null;
  hourly_rate: NumericValue;
  avg_rating: number;
  rating_count: number;
  verification_status: VerificationStatus;
  location: string | null;
}

export interface Application {
  id: number;
  vacancy: number;
  vacancy_title: string;
  vacancy_salary: number;
  caretaker: number;
  caretaker_name: string;
  caretaker_email: string;
  caretaker_phone: string;
  caretaker_details: CaretakerDetails | null;
  message: string;
  status: ApplicationStatus;
  applied_at: string;
}

export interface ApplyPayload {
  vacancy: number;
  message?: string;
}

export interface AcceptApplicationPayload {
  agreed_price: number;
  start_date: string;
  end_date: string;
  work_schedule: string;
  tasks: string;
  special_terms?: string;
}

export interface AcceptApplicationResponse {
  message: string;
  agreement_id: string;
}
