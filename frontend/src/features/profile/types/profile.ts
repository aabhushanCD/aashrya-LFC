import type { AccountStatus, UserRole } from "@/features/auth/types/auth";
import type { LocationData } from "@/features/location/types/location";
import type { NumericValue } from "@/shared/types/api";

export type VerificationStatus = "pending" | "verified" | "rejected";

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface AvailabilitySlot {
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
}

export interface UserProfile {
  experience_years: number;
  certifications: string | null;
  bio: string | null;
  hourly_rate: NumericValue;
  avg_rating: number;
  rating_count: number;
  verification_status: VerificationStatus;
  location: LocationData | null;
}

export interface AccountProfile {
  user_id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  is_verified: boolean;
  email_verified?: boolean;
  avatar_url?: string | null;
  profile: UserProfile | null;
}

export interface ProfileUpdatePayload {
  experience_years?: number;
  certifications?: string | null;
  bio?: string | null;
  hourly_rate?: number;
}

export interface PublicProfileStats {
  vacancies_posted?: number;
  open_vacancies?: number;
  applications_received?: number;
  applications_submitted?: number;
  applications_accepted?: number;
}

export interface PublicProfile {
  user_id: number;
  name: string;
  role: UserRole;
  joined_at: string;
  is_own_profile: boolean;
  avatar_url?: string | null;
  email: string | null;
  phone: string | null;
  profile: UserProfile | null;
  location: LocationData | null;
  stats: PublicProfileStats;
}
