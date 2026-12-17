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
  profile: UserProfile | null;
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
  };
  profile: UserProfile | null;
}
