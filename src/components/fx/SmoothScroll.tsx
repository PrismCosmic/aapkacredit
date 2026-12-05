"use client";

import { useEffect } from "react";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    let started = false;

    const initSmoothScroll = async () => {
      if (started || cancelled) return;
      started = true;
      removeListeners();

      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
      });

      lenis.on("scroll", ScrollTrigger.update);

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      cleanup = () => {
        gsap.ticker.remove(onTick);
        lenis.destroy();
      };
    };

    const removeListeners = () => {
      window.removeEventListener("wheel", initSmoothScroll);
      window.removeEventListener("touchstart", initSmoothScroll);
      window.removeEventListener("scroll", initSmoothScroll);
    };

    window.addEventListener("wheel", initSmoothScroll, { once: true, passive: true });
    window.addEventListener("touchstart", initSmoothScroll, { once: true, passive: true });
    window.addEventListener("scroll", initSmoothScroll, { once: true, passive: true });

    return () => {
      cancelled = true;
      removeListeners();
      cleanup?.();
    };
  }, []);

  return children;
}
