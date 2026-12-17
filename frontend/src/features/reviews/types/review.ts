export interface Review {
  id: number;
  reviewer: number;
  reviewer_name: string;
  reviewee: number;
  reviewee_name: string;
  rating: number;
  job: number;
  job_title: string;
  comment: string | null;
  created_at: string;
  is_visible: boolean;
}

export interface ReviewCreatePayload {
  reviewee: number;
  job: number;
  rating: number;
  comment?: string;
}

export interface ReviewUpdatePayload {
  rating?: number;
  comment?: string;
}
