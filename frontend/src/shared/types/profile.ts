import type { AccountStatus, UserRole } from "./auth";
import type { NumericValue } from "./api";

export type VerificationStatus = "pending" | "verified" | "rejected";

export interface LocationData {
  address: string;
  latitude: NumericValue;
  longitude: NumericValue;
}

export interface LocationPayload {
  address: string;
  latitude: number;
  longitude: number;
}

export interface ResolvedLocation extends LocationData {
  area: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  display_name: string;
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
  email: string | null;
  phone: string | null;
  profile: UserProfile | null;
  location: LocationData | null;
  stats: PublicProfileStats;
}
