import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { CaretakerSearchParams, CaretakerSearchResult } from "@/features/search/types/search";

export const searchService = {
  async caretakers(params: CaretakerSearchParams): Promise<CaretakerSearchResult[]> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== "" && value !== undefined && value !== null),
    );
    const { data } = await axiosInstance.get<CaretakerSearchResult[]>(
      API_PATHS.SEARCH.CARETAKERS,
      { params: cleanParams },
    );
    return data;
  },
};
