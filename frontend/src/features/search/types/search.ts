export interface CaretakerSearchResult {
  caretaker_id: number;
  name: string;
  rating: number;
  hourly_rate: number;
  distance_km: number;
  address: string;
  avatar_url?: string;
}

export interface CaretakerSearchParams {
  radius?: string | number;
  min_rate?: string | number;
  max_rate?: string | number;
  min_rating?: string | number;
  day?: string;
  time?: string;
}
