"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function GsapParallax({
  children,
  className,
  speed = 1,
  direction = "y",
  start = "top bottom",
  end = "bottom top",
  scaleDepth = 1, // 1 = no scaling. <1 = shrinks into background. >1 = zooms into foreground.
  opacityFade = false, // If true, fades out as it scrolls.
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
  direction?: "y" | "x" | "none";
  start?: string;
  end?: string;
  scaleDepth?: number;
  opacityFade?: boolean;
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = targetRef.current;
    const trigger = triggerRef.current;
    if (!target || !trigger) return;

    let cancelled = false;
    let revertCtx: (() => void) | undefined;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      const yValue = direction === "y" ? 100 * speed : 0;
      const xValue = direction === "x" ? 100 * speed : 0;

      const ctx = gsap.context(() => {
        gsap.fromTo(
          target,
          {
            y: direction === "y" ? -yValue : 0,
            x: direction === "x" ? -xValue : 0,
            scale: 1,
            opacity: 1,
          },
          {
            y: direction === "y" ? yValue : 0,
            x: direction === "x" ? xValue : 0,
            scale: scaleDepth,
            opacity: opacityFade ? 0 : 1,
            ease: "none",
            scrollTrigger: {
              trigger,
              start,
              end,
              scrub: true,
            },
          }
        );
      });

      revertCtx = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      revertCtx?.();
    };
  }, [speed, direction, start, end, scaleDepth, opacityFade]);

  return (
    <div ref={triggerRef} className={cn("relative", className)}>
      <div ref={targetRef} className="w-full h-full transform-style-3d">
        {children}
      </div>
    </div>
  );
}
