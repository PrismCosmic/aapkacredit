"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType } from "react";

const EligibilityCalculator = dynamic(
  () => import("@/components/landing/EligibilityCalculator").then((m) => m.EligibilityCalculator),
  { ssr: false }
);
const Features = dynamic(
  () => import("@/components/landing/Features").then((m) => m.Features),
  { ssr: false }
);
const CreditScoreCheck = dynamic(
  () => import("@/components/landing/CreditScoreCheck").then((m) => m.CreditScoreCheck),
  { ssr: false }
);
const HowItWorks = dynamic(
  () => import("@/components/landing/HowItWorks").then((m) => m.HowItWorks),
  { ssr: false }
);
const DashboardShowcase = dynamic(
  () => import("@/components/landing/DashboardShowcase").then((m) => m.DashboardShowcase),
  { ssr: false }
);
const Security = dynamic(
  () => import("@/components/landing/Security").then((m) => m.Security),
  { ssr: false }
);
const MobileAppShowcase = dynamic(
  () => import("@/components/landing/MobileAppShowcase").then((m) => m.MobileAppShowcase),
  { ssr: false }
);
const Education = dynamic(
  () => import("@/components/landing/Education").then((m) => m.Education),
  { ssr: false }
);
const Stats = dynamic(
  () => import("@/components/landing/Stats").then((m) => m.Stats),
  { ssr: false }
);
const Testimonials = dynamic(
  () => import("@/components/landing/Testimonials").then((m) => m.Testimonials),
  { ssr: false }
);
const FinalCta = dynamic(
  () => import("@/components/landing/FinalCta").then((m) => m.FinalCta),
  { ssr: false }
);
const Contact = dynamic(
  () => import("@/components/landing/Contact").then((m) => m.Contact),
  { ssr: false }
);
const StickyApplyBar = dynamic(
  () => import("@/components/landing/StickyApplyBar").then((m) => m.StickyApplyBar),
  { ssr: false }
);

function DeferredWidget({
  Component,
  minHeightClass,
  id,
}: {
  Component: ComponentType;
  minHeightClass: string;
  id?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: "350px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (mounted) return <Component />;
  return <div ref={hostRef} id={id} className={minHeightClass} aria-hidden="true" />;
}

export function LazyEligibilityCalculator() {
  return <DeferredWidget Component={EligibilityCalculator} minHeightClass="min-h-[680px]" id="calculator" />;
}

export function LazyFeatures() {
  return <DeferredWidget Component={Features} minHeightClass="min-h-[600px]" id="features" />;
}

export function LazyCreditScoreCheck() {
  return <DeferredWidget Component={CreditScoreCheck} minHeightClass="min-h-[520px]" />;
}

export function LazyHowItWorks() {
  return <DeferredWidget Component={HowItWorks} minHeightClass="min-h-[560px]" id="how" />;
}

export function LazyDashboardShowcase() {
  return <DeferredWidget Component={DashboardShowcase} minHeightClass="min-h-[640px]" />;
}

export function LazySecurity() {
  return <DeferredWidget Component={Security} minHeightClass="min-h-[600px]" id="security" />;
}

export function LazyMobileAppShowcase() {
  return <DeferredWidget Component={MobileAppShowcase} minHeightClass="min-h-[560px]" />;
}

export function LazyEducation() {
  return <DeferredWidget Component={Education} minHeightClass="min-h-[540px]" />;
}

export function LazyStats() {
  return <DeferredWidget Component={Stats} minHeightClass="min-h-[280px]" />;
}

export function LazyTestimonials() {
  return <DeferredWidget Component={Testimonials} minHeightClass="min-h-[600px]" />;
}

export function LazyFinalCta() {
  return <DeferredWidget Component={FinalCta} minHeightClass="min-h-[380px]" />;
}

export function LazyContact() {
  return <DeferredWidget Component={Contact} minHeightClass="min-h-[640px]" id="contact" />;
}

export function LazyStickyApplyBar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 300) {
        setScrolled(true);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return scrolled ? <StickyApplyBar /> : null;
}
