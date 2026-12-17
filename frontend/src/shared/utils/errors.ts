import type { ApiErrorData } from "@/shared/types/api";

interface ErrorWithResponse {
  response?: { data?: unknown };
  code?: string;
  message?: string;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!error || typeof error !== "object") return fallback;

  const candidate = error as ErrorWithResponse;
  const data = candidate.response?.data;

  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const body = data as ApiErrorData;
    if (typeof body.error === "string") return body.error;
    if (typeof body.message === "string") return body.message;
    if (Array.isArray(body.message) && body.message.length) return String(body.message[0]);
    if (typeof body.detail === "string") return body.detail;

    const firstValue = Object.values(body)[0];
    if (Array.isArray(firstValue) && firstValue.length) return String(firstValue[0]);
    if (typeof firstValue === "string") return firstValue;
  }

  if (candidate.code === "ERR_NETWORK") {
    return "Unable to reach the server. Check that the backend is running.";
  }

  return candidate.message || fallback;
}

export function getErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const data = (error as ErrorWithResponse).response?.data;
  if (data && typeof data === "object") {
    const code = (data as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

export function getErrorEmail(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const data = (error as ErrorWithResponse).response?.data;
  if (data && typeof data === "object") {
    const email = (data as { email?: unknown }).email;
    if (typeof email === "string") return email;
  }
  return undefined;
}

export function getFieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== "object") return {};
  const data = (error as ErrorWithResponse).response?.data;
  if (!data || typeof data !== "object") return {};

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (key === "error" || key === "message" || key === "detail") continue;
    if (Array.isArray(value) && value.length) result[key] = String(value[0]);
    else if (typeof value === "string") result[key] = value;
  }
  return result;
}
