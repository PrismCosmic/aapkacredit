"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function DeferredAnalytics({ gaId }: { gaId: string }) {
  useEffect(() => {
    if (!gaId || !gaId.startsWith("G-")) return;

    let loaded = false;

    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", loadGa);
      window.removeEventListener("keydown", loadGa);
      window.removeEventListener("scroll", loadGa);
      window.removeEventListener("touchstart", loadGa);
    };

    const loadGa = () => {
      if (loaded) return;
      loaded = true;
      cleanup();

      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag("js", new Date());
      window.gtag("config", gaId, {
        page_path: window.location.pathname,
        send_page_view: true,
        cookie_flags: "SameSite=None;Secure",
      });

      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(script);
    };

    window.addEventListener("pointerdown", loadGa, { once: true, passive: true });
    window.addEventListener("keydown", loadGa, { once: true, passive: true });
    window.addEventListener("scroll", loadGa, { once: true, passive: true });
    window.addEventListener("touchstart", loadGa, { once: true, passive: true });
    const timer = setTimeout(loadGa, 8000);

    return cleanup;
  }, [gaId]);

  return null;
}
