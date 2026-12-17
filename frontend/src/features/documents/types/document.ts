import type { UserRole } from "@/features/auth/types/auth";

export type DocumentType = "id_proof" | "address_proof" | "certificate" | "other";
export type DocumentStatus = "pending" | "approved" | "rejected";

export interface UserDocument {
  document_id: string;
  document_type: DocumentType;
  document_type_label?: string;
  file_url: string;
  status: DocumentStatus;
  uploaded_at: string;
  rejection_reason: string | null;
}

export interface PendingDocumentItem {
  document: {
    id: string;
    type: { value: DocumentType; label: string };
    file_url: string;
    status: DocumentStatus;
    uploaded_at: string;
  };
  user: {
    id: number;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    account_status: string;
    is_verified: boolean;
    joined_at: string;
  };
  review: {
    reviewed_at: string | null;
    reviewed_by: string | null;
    rejection_reason: string | null;
  };
  actions: {
    can_approve: boolean;
    can_reject: boolean;
    can_view: boolean;
  };
}
