"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface DeviceMetadata {
  deviceId?: string;
  screen?: string;
  platform?: string;
  deviceType?: string;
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
  deviceMeta?: DeviceMetadata
): Promise<{ success: boolean; error?: string }> {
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

    const cookieStore = await cookies();
    cookieStore.set("customer_session", String(data.data.access_token), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    if (data.data.refresh_token) {
      cookieStore.set("customer_refresh", String(data.data.refresh_token), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
    }

    return { success: true };
  } catch {
    return { success: false, error: "Unable to verify OTP right now. Please try again." };
  }
}

export async function customerLoginWithPinAction(
  phone: string,
  pin: string,
  deviceMeta?: DeviceMetadata
): Promise<{ success: boolean; error?: string }> {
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

    const cookieStore = await cookies();
    cookieStore.set("customer_session", String(data.data.access_token), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    if (data.data.refresh_token) {
      cookieStore.set("customer_refresh", String(data.data.refresh_token), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
    }

    return { success: true };
  } catch {
    return { success: false, error: "Unable to verify PIN right now. Please try again." };
  }
}

export async function customerLogoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("customer_session");
  cookieStore.delete("customer_refresh");
  redirect("/");
}
