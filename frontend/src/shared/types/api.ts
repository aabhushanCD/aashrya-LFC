export type ApiFieldErrors = Record<string, string | string[]>;

export interface ApiErrorData {
  error?: string;
  message?: string | string[];
  detail?: string;
  [key: string]: unknown;
}

export type NumericValue = string | number;
