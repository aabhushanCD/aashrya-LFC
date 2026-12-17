import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { Review, ReviewCreatePayload, ReviewUpdatePayload } from "@/features/reviews/types/review";

interface MineReviewParams {
  job?: number | string;
  reviewee?: number | string;
}

export const reviewService = {
  async listForUser(userId: number | string): Promise<Review[]> {
    const { data } = await axiosInstance.get<Review[]>(`reviews/user/${userId}/`);
    return data;
  },
  async mine(params?: MineReviewParams): Promise<Review[]> {
    const { data } = await axiosInstance.get<Review[]>(API_PATHS.REVIEWS.MINE, { params });
    return data;
  },
  async create(payload: ReviewCreatePayload): Promise<Review> {
    const { data } = await axiosInstance.post<Review>(API_PATHS.REVIEWS.BASE, payload);
    return data;
  },
  async update(id: number, payload: ReviewUpdatePayload): Promise<Review> {
    const { data } = await axiosInstance.put<Review>(`reviews/${id}/update/`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await axiosInstance.delete(`reviews/${id}/delete/`);
  },
};
