import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { LocationData, LocationPayload, ResolvedLocation } from "@/features/location/types/location";

export const locationService = {
  async resolve(latitude: number, longitude: number): Promise<ResolvedLocation> {
    const { data } = await axiosInstance.get<ResolvedLocation>(API_PATHS.LOCATION.RESOLVE, {
      params: { latitude, longitude },
    });
    return data;
  },
  async save(payload: LocationPayload): Promise<LocationData> {
    const { data } = await axiosInstance.post<LocationData>(API_PATHS.LOCATION.SET, payload);
    return data;
  },
};
