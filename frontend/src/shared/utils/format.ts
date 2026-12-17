import type { NumericValue } from "@/shared/types/api";

export function formatDate(value: string | null | undefined, options: Intl.DateTimeFormatOptions = {}): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrency(value: NumericValue | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (Number.isNaN(number)) return String(value);
  return `Rs. ${number.toLocaleString()}`;
}

export function initials(name = ""): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

export function roleHome(role: string | null | undefined): string {
  if (role === "admin") return "/admin";
  if (role === "caretaker") return "/caretaker";
  return "/careseeker";
}

export function roleLabel(role: string | null | undefined): string {
  const labels: Record<string, string> = {
    admin: "Administrator",
    caretaker: "Caretaker",
    careseeker: "Careseeker",
  };
  return (role && labels[role]) || "User";
}
