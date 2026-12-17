import type { AccountStatus, UserRole } from "@/features/auth/types/auth";
import type { UserProfile } from "@/features/profile/types/profile";

export interface AdminUserListItem {
  user_id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  status: AccountStatus;
  is_verified: boolean;
  is_active: boolean;
  joined_at: string;
  avatar_url?: string | null;
  profile: UserProfile | null;
}

export type AdminUserAction = "suspend" | "reactivate" | "verify" | "unverify";

export interface AgreementTemplateItem {
  template_id: string;
  title: string;
  body: string;
  is_active: boolean;
  created_at: string;
}

export interface AgreementTemplatePayload {
  title: string;
  body: string;
  is_active: boolean;
}

export interface AdminUsersResponse {
  count: number;
  total: number;
  users: AdminUserListItem[];
}

export interface AdminUserDetail {
  user: {
    id: number;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    status: AccountStatus;
    is_verified: boolean;
    is_active: boolean;
    joined_at: string;
    avatar_url?: string | null;
  };
  profile: UserProfile | null;
}
