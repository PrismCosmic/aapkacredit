"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const LazyGlobeCanvas = dynamic(
  () => import("@/components/landing/GlobeCanvas").then((m) => m.GlobeCanvas),
  { ssr: false }
);

export function GlobeScene() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="w-full h-full">
      {shouldRender ? (
        <LazyGlobeCanvas />
      ) : (
        <div
          aria-hidden="true"
          className="w-full h-full rounded-full bg-radial from-blue-500/20 via-slate-900/40 to-transparent"
        />
      )}
    </div>
  );
}
