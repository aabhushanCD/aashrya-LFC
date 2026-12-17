import type { NumericValue } from "@/shared/types/api";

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
