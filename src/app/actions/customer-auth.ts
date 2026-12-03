"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL } from "@/lib/env";

export interface DeviceMetadata {
  deviceId?: string;
  screen?: string;
  platform?: string;
  deviceType?: string;
}

export interface CustomerAuthResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
  userMode?: string;
  isExistingUser?: boolean;
}

async function getForwardedHeaders(deviceMeta?: DeviceMetadata): Promise<Record<string, string>> {
  const reqHeaders = await headers();
  const fwdHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const ip = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip");
  if (ip) fwdHeaders["X-Forwarded-For"] = ip;

  const ua = reqHeaders.get("user-agent");
  if (ua) fwdHeaders["User-Agent"] = ua;

  if (deviceMeta?.deviceId) fwdHeaders["X-Device-Id"] = deviceMeta.deviceId;
  if (deviceMeta?.screen) fwdHeaders["X-Device-Screen"] = deviceMeta.screen;
  if (deviceMeta?.platform) fwdHeaders["X-Device-Platform"] = deviceMeta.platform;
  if (deviceMeta?.deviceType) fwdHeaders["X-Device-Type"] = deviceMeta.deviceType;

  return fwdHeaders;
}

async function resolveSmartPostAuthDestination(
  accessToken: string,
  requestedNext?: string
): Promise<{ redirectTo: string; userMode: string; isExistingUser: boolean }> {
  const safeNext =
    requestedNext && requestedNext.startsWith("/user/")
      ? requestedNext
      : "/user/dashboard";

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_URL}/loans/dashboard-summary`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return { redirectTo: safeNext, userMode: "ACQUISITION", isExistingUser: false };
    }

    const json = await res.json().catch(() => null);
    const summary = json?.data ?? json ?? {};
    const mode = String(summary?.mode || "ACQUISITION").toUpperCase();
    const loanId = summary?.loan?.id ? String(summary.loan.id) : "";
    const hasProfile = Boolean(summary?.user?.full_name || summary?.user?.pan_number);
    const isExistingUser = mode !== "ACQUISITION" || hasProfile || Boolean(loanId);

    if (mode === "OVERDUE" || mode === "ACTIVE") {
      // Allow explicit account/payment routes, otherwise land directly on Active/Overdue dashboard
      const allowSpecific =
        safeNext.startsWith("/user/loans") ||
        safeNext.startsWith("/user/checkout") ||
        safeNext.startsWith("/user/profile") ||
        safeNext.startsWith("/user/apply/status");
      return {
        redirectTo: allowSpecific ? safeNext : "/user/dashboard",
        userMode: mode,
        isExistingUser: true,
      };
    }

    if (mode === "APPLICATION_IN_PROGRESS" && loanId) {
      // If user clicked Apply while an application is already in progress, jump straight to status/next step
      if (safeNext.startsWith("/user/apply") && !safeNext.startsWith("/user/apply/status")) {
        return {
          redirectTo: `/user/apply/status?loan_id=${encodeURIComponent(loanId)}`,
          userMode: mode,
          isExistingUser: true,
        };
      }
      return {
        redirectTo: safeNext === "/user/apply" ? `/user/apply/status?loan_id=${encodeURIComponent(loanId)}` : safeNext,
        userMode: mode,
        isExistingUser: true,
      };
    }

    return {
      redirectTo: safeNext,
      userMode: mode,
      isExistingUser,
    };
  } catch {
    return { redirectTo: safeNext, userMode: "ACQUISITION", isExistingUser: false };
  }
}

async function persistCustomerSession(
  accessToken: string,
  refreshToken: string | undefined,
  requestedNext?: string
): Promise<CustomerAuthResult> {
  const cookieStore = await cookies();
  cookieStore.set("customer_session", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });

  if (refreshToken) {
    cookieStore.set("customer_refresh", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
  }

  const resolved = await resolveSmartPostAuthDestination(accessToken, requestedNext);
  return {
    success: true,
    redirectTo: resolved.redirectTo,
    userMode: resolved.userMode,
    isExistingUser: resolved.isExistingUser,
  };
}

export async function sendOtpAction(mobileNumber: string, deviceMeta?: DeviceMetadata) {
  const cleanPhone = mobileNumber.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return { success: false, error: "Please enter a valid 10-digit Indian mobile number" };
  }

  try {
    const fwdHeaders = await getForwardedHeaders(deviceMeta);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${API_URL}/auth/send-otp`, {
      method: "POST",
      headers: fwdHeaders,
      body: JSON.stringify({ mobile_number: cleanPhone }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return { success: false, error: data?.message || data?.detail || "Failed to send OTP" };
    }
    return { success: true, message: data.message || "OTP sent successfully" };
  } catch {
    return { success: false, error: "Unable to reach OTP service. Please try again." };
  }
}

export async function customerLoginAction(
  phone: string,
  otp: string,
  referralCode?: string,
  deviceMeta?: DeviceMetadata,
  requestedNext?: string
): Promise<CustomerAuthResult> {
  const cleanPhone = phone.replace(/\D/g, "");
  const cleanOtp = otp.trim();

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return { success: false, error: "Invalid mobile number" };
  }
  if (!/^\d{4,6}$/.test(cleanOtp)) {
    return { success: false, error: "Please enter a valid numeric OTP" };
  }

  try {
    const fwdHeaders = await getForwardedHeaders(deviceMeta);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${API_URL}/auth/verify-otp`, {
      method: "POST",
      headers: fwdHeaders,
      body: JSON.stringify({
        mobile_number: cleanPhone,
        otp: cleanOtp,
        ...(referralCode?.trim() ? { referral_code: referralCode.trim() } : {}),
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.data?.access_token) {
      return {
        success: false,
        error: data?.message || data?.detail || "Invalid or expired OTP. Please try again.",
      };
    }

    return await persistCustomerSession(
      String(data.data.access_token),
      data.data.refresh_token ? String(data.data.refresh_token) : undefined,
      requestedNext
    );
  } catch {
    return { success: false, error: "Unable to verify OTP right now. Please try again." };
  }
}

export async function customerLoginWithPinAction(
  phone: string,
  pin: string,
  deviceMeta?: DeviceMetadata,
  requestedNext?: string
): Promise<CustomerAuthResult> {
  const cleanPhone = phone.replace(/\D/g, "");
  const cleanPin = pin.trim();

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return { success: false, error: "Invalid mobile number" };
  }
  if (!/^\d{4,6}$/.test(cleanPin)) {
    return { success: false, error: "Please enter your valid security PIN" };
  }

  try {
    const fwdHeaders = await getForwardedHeaders(deviceMeta);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${API_URL}/auth/login-with-pin`, {
      method: "POST",
      headers: fwdHeaders,
      body: JSON.stringify({
        mobile_number: cleanPhone,
        pin_number: cleanPin,
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.data?.access_token) {
      return {
        success: false,
        error: data?.message || data?.detail || "Invalid mobile number or PIN. Please try again.",
      };
    }

    return await persistCustomerSession(
      String(data.data.access_token),
      data.data.refresh_token ? String(data.data.refresh_token) : undefined,
      requestedNext
    );
  } catch {
    return { success: false, error: "Unable to verify PIN right now. Please try again." };
  }
}

export async function checkMobileAction(
  mobileNumber: string
): Promise<{ success: boolean; exists?: boolean; has_pin?: boolean }> {
  const cleanPhone = mobileNumber.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return { success: false };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_URL}/auth/check-mobile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile_number: cleanPhone }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);
    const json = await res.json().catch(() => null);
    const data = json?.data || {};
    const hasPin =
      data?.has_pin === true ||
      String(data?.auth_type || "").toUpperCase() === "PIN";
    return {
      success: res.ok && json?.success !== false,
      exists: Boolean(data?.exists),
      has_pin: hasPin,
    };
  } catch {
    return { success: false };
  }
}

export async function setCustomerPinAction(
  pin: string
): Promise<{ success: boolean; error?: string }> {
  const cleanPin = pin.trim();
  if (!/^\d{4,6}$/.test(cleanPin)) {
    return { success: false, error: "PIN must be 4 to 6 numeric digits" };
  }

  const token = (await cookies()).get("customer_session")?.value;
  if (!token) {
    return { success: false, error: "Please log in again" };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_URL}/auth/set-pin`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pin_number: cleanPin }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);
    const json = await res.json().catch(() => null);
    if (!res.ok || json?.success === false) {
      return { success: false, error: json?.message || "Failed to set security PIN" };
    }
    return { success: true };
  } catch {
    return { success: false, error: "Network error while saving PIN" };
  }
}

export async function customerLogoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("customer_session");
  cookieStore.delete("customer_refresh");
  redirect("/user/login");
}
