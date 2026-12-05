import type { Metadata } from "next";
import { Hero } from "@/components/landing/Hero";
import { LendingPartners } from "@/components/landing/LendingPartners";
import { TrustPillars } from "@/components/landing/TrustPillars";
import { LoanProducts } from "@/components/landing/LoanProducts";
import { HomepageSeoContent } from "@/components/landing/HomepageSeoContent";
import { Faq } from "@/components/landing/Faq";
import {
  LazyEligibilityCalculator,
  LazyFeatures,
  LazyCreditScoreCheck,
  LazyHowItWorks,
  LazyDashboardShowcase,
  LazySecurity,
  LazyMobileAppShowcase,
  LazyEducation,
  LazyStats,
  LazyTestimonials,
  LazyFinalCta,
  LazyContact,
  LazyStickyApplyBar,
} from "@/components/landing/LazyLandingWidgets";
import { BreadcrumbSchema } from "@/components/seo/BreadcrumbSchema";

export const metadata: Metadata = {
  title: { absolute: "Instant Loans & Credit | Aapka Credit India" },
  description:
    "Get instant personal, business & education loans up to ₹50L. Check eligibility in seconds — zero credit score impact. Zero hidden fees. Powered by Aapka Credit.",
  alternates: {
    canonical: "https://aapkacredit.com",
  },
  openGraph: {
    title: "Instant Loans & Credit | Aapka Credit India",
    description:
      "Get instant personal, business & education loans up to ₹50L. Check eligibility in seconds — zero credit score impact. Zero hidden fees.",
    url: "https://aapkacredit.com",
    type: "website",
  },
};

export default function Home() {
  return (
    <>
      <BreadcrumbSchema items={[]} />

      <Hero />
      <LendingPartners />
      <TrustPillars />
      <div className="[&>*]:[content-visibility:auto] [&>*]:[contain-intrinsic-size:1px_650px]">
        <LoanProducts />
        <LazyEligibilityCalculator />
        <LazyFeatures />
        <LazyCreditScoreCheck />
        <LazyHowItWorks />
        <LazyDashboardShowcase />
        <LazySecurity />
        <LazyMobileAppShowcase />
        <LazyEducation />
        <LazyStats />
        <LazyTestimonials />

        <HomepageSeoContent />

        <Faq />
        <LazyFinalCta />
        <LazyContact />
      </div>
      <LazyStickyApplyBar />
    </>
  );
}
