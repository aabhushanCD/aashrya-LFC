export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;

  const data = error.response?.data;

  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;
    if (typeof data.detail === "string") return data.detail;

    const firstValue = Object.values(data)[0];
    if (Array.isArray(firstValue) && firstValue.length) return String(firstValue[0]);
    if (typeof firstValue === "string") return firstValue;
  }

  if (error.code === "ERR_NETWORK") {
    return "Unable to reach the server. Check that the backend is running.";
  }

  return error.message || fallback;
}

export function getFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== "object") return {};

  const result = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "error" || key === "message" || key === "detail") continue;
    if (Array.isArray(value) && value.length) result[key] = String(value[0]);
    else if (typeof value === "string") result[key] = value;
  }
  return result;
}
