import type { Metadata } from "next";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import { Hero } from "@/components/landing/Hero";
import { LendingPartners } from "@/components/landing/LendingPartners";
import { TrustPillars } from "@/components/landing/TrustPillars";
import { LoanProducts } from "@/components/landing/LoanProducts";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { DashboardShowcase } from "@/components/landing/DashboardShowcase";
import { Security } from "@/components/landing/Security";
import { Education } from "@/components/landing/Education";
import { Stats } from "@/components/landing/Stats";
import { Testimonials } from "@/components/landing/Testimonials";
import { HomepageSeoContent } from "@/components/landing/HomepageSeoContent";
import { Faq } from "@/components/landing/Faq";
import { LazyStickyApplyBar } from "@/components/landing/LazyLandingWidgets";
import { BreadcrumbSchema } from "@/components/seo/BreadcrumbSchema";

const EligibilityCalculator = dynamic(() =>
  import("@/components/landing/EligibilityCalculator").then((m) => m.EligibilityCalculator)
);
const CreditScoreCheck = dynamic(() =>
  import("@/components/landing/CreditScoreCheck").then((m) => m.CreditScoreCheck)
);
const MobileAppShowcase = dynamic(() =>
  import("@/components/landing/MobileAppShowcase").then((m) => m.MobileAppShowcase)
);
const FinalCta = dynamic(() =>
  import("@/components/landing/FinalCta").then((m) => m.FinalCta)
);
const Contact = dynamic(() =>
  import("@/components/landing/Contact").then((m) => m.Contact)
);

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
        <Suspense fallback={null}>
          <EligibilityCalculator />
        </Suspense>
        <Features />
        <Suspense fallback={null}>
          <CreditScoreCheck />
        </Suspense>
        <HowItWorks />
        <DashboardShowcase />
        <Security />
        <Suspense fallback={null}>
          <MobileAppShowcase />
        </Suspense>
        <Education />
        <Stats />
        <Testimonials />

        <HomepageSeoContent />

        <Faq />
        <Suspense fallback={null}>
          <FinalCta />
        </Suspense>
        <Suspense fallback={null}>
          <Contact />
        </Suspense>
      </div>
      <LazyStickyApplyBar />
    </>
  );
}
