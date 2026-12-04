const DEFAULT_API_URL =
  process.env.NODE_ENV === "production"
    ? "https://backend.aapkacredit.com/api/v1"
    : "http://localhost:8000/api/v1";

export const API_URL = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  DEFAULT_API_URL
).replace(/\/+$/, "");

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://aapkacredit.com"
).replace(/\/+$/, "");
