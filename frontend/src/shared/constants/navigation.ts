import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  ClipboardList,
  FileCheck2,
  FileSignature,
  LayoutDashboard,
  PlusCircle,
  Search,
  ShieldAlert,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { UserRole } from "@/features/auth/types/auth";

export interface NavigationItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export const ROLE_NAVIGATION: Record<UserRole, NavigationItem[]> = {
  careseeker: [
    { to: "/careseeker", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/careseeker/post-create", label: "Post a vacancy", icon: PlusCircle },
    { to: "/careseeker/vacancies", label: "My vacancies", icon: Briefcase },
    { to: "/careseeker/applicants", label: "Applicants", icon: Users },
    { to: "/careseeker/caretakers", label: "Find caretakers", icon: Search },
    { to: "/careseeker/agreements", label: "Agreements", icon: FileSignature },
    { to: "/careseeker/disputes", label: "Disputes", icon: ShieldAlert },
    { to: "/careseeker/profile", label: "Account", icon: UserRound },
  ],
  caretaker: [
    { to: "/caretaker", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/caretaker/jobs", label: "Find jobs", icon: Search },
    { to: "/caretaker/applications", label: "My applications", icon: ClipboardList },
    { to: "/caretaker/earnings", label: "Earnings", icon: Wallet },
    { to: "/caretaker/agreements", label: "Agreements", icon: FileSignature },
    { to: "/caretaker/disputes", label: "Disputes", icon: ShieldAlert },
    { to: "/caretaker/profile", label: "Profile & documents", icon: UserRound },
  ],
  admin: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/manage-user", label: "Users", icon: Users },
    { to: "/admin/document-requests", label: "Document reviews", icon: FileCheck2 },
    { to: "/admin/payments", label: "Payments & escrow", icon: Wallet },
    { to: "/admin/payouts", label: "Payouts", icon: Wallet },
    { to: "/admin/templates", label: "Agreement templates", icon: FileSignature },
    { to: "/admin/disputes", label: "Disputes", icon: ShieldAlert },
    { to: "/admin/profile", label: "Account", icon: UserRound },
  ],
};
