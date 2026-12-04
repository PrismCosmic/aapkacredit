"use client";

export interface ClientDeviceTelemetry {
  deviceId: string;
  deviceType: "Mobile" | "Tablet" | "Desktop";
  platform: string;
  browser: string;
  screen: string;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server-side";

  try {
    const existing = localStorage.getItem("aapkacredit_device_id");
    if (existing && existing.length >= 16) return existing;

    const newId =
      "dev_" +
      Math.random().toString(36).substring(2, 10) +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 6);

    localStorage.setItem("aapkacredit_device_id", newId);
    return newId;
  } catch {
    return "dev_ephemeral_" + Date.now();
  }
}

export function getClientDeviceTelemetry(): ClientDeviceTelemetry {
  if (typeof window === "undefined") {
    return {
      deviceId: "server",
      deviceType: "Desktop",
      platform: "Unknown",
      browser: "Unknown",
      screen: "0x0",
    };
  }

  const ua = (navigator.userAgent || "").toLowerCase();
  const width = window.innerWidth || window.screen.width || 0;

  // Device Form Factor
  let deviceType: "Mobile" | "Tablet" | "Desktop" = "Desktop";
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) {
    deviceType = "Tablet";
  } else if (/mobile|iphone|ipod|android/i.test(ua) || width < 768) {
    deviceType = "Mobile";
  }

  // OS / Platform
  let platform = "Other";
  if (/iphone|ipad|ipod/i.test(ua)) platform = "iOS";
  else if (/android/i.test(ua)) platform = "Android";
  else if (/windows/i.test(ua)) platform = "Windows";
  else if (/macintosh|mac os x/i.test(ua)) platform = "macOS";
  else if (/linux/i.test(ua)) platform = "Linux";

  // Browser
  let browser = "Browser";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/chrome\//i.test(ua) && !/opr\//i.test(ua)) browser = "Chrome";
  else if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) browser = "Safari";
  else if (/firefox\//i.test(ua)) browser = "Firefox";
  else if (/opr\//i.test(ua)) browser = "Opera";

  const screen = `${window.screen?.width || 0}x${window.screen?.height || 0}`;

  return {
    deviceId: getOrCreateDeviceId(),
    deviceType,
    platform,
    browser,
    screen,
  };
}

export function getDeviceHeaders(): Record<string, string> {
  const telemetry = getClientDeviceTelemetry();
  return {
    "X-Device-Id": telemetry.deviceId,
    "X-Device-Screen": telemetry.screen,
    "X-Device-Platform": telemetry.platform,
    "X-Device-Type": telemetry.deviceType,
  };
}
