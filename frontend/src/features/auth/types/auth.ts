export type UserRole = "careseeker" | "caretaker" | "admin";
export type AccountStatus = "active" | "inactive" | "suspended" | "pending";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  email_verified?: boolean;
  avatar_url?: string | null;
}

export interface LoginResponse {
  message: string;
  user: AuthUser;
}

export interface LoginCredentials {
  phone: string;
  password: string;
}

export interface RegisterPayload extends LoginCredentials {
  name: string;
  email: string;
  role: Exclude<UserRole, "admin">;
}

export interface MessageResponse {
  message: string;
}
