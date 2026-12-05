"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const LazyHeroCanvas = dynamic(
  () => import("@/components/landing/HeroCanvas").then((m) => m.HeroCanvas),
  { ssr: false }
);

export function HeroScene() {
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
    <div ref={hostRef} className="absolute inset-0">
      <div className="absolute inset-0 aurora-bg" />
      {shouldRender ? <LazyHeroCanvas /> : null}
    </div>
  );
}
