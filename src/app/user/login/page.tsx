import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import blacklogo from "@/assets/blacklogo.svg";
import { CustomerLoginForm } from "@/components/auth/CustomerLoginForm";

export const metadata = {
  title: "Customer Login | Aapka Credit",
  description: "Sign in to your Aapka Credit borrower dashboard to apply or track your loan.",
};

function extractMobileFromParams(mobileParam?: string, nextParam?: string): string {
  if (mobileParam) {
    const clean = mobileParam.replace(/\D/g, "").slice(-10);
    if (/^[6-9]\d{9}$/.test(clean)) return clean;
  }
  if (nextParam) {
    try {
      const url = new URL(nextParam, "https://aapkacredit.com");
      const m = url.searchParams.get("mobile")?.replace(/\D/g, "").slice(-10) || "";
      if (/^[6-9]\d{9}$/.test(m)) return m;
    } catch {}
  }
  return "";
}

export default async function UserLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mobile?: string }>;
}) {
  const params = await searchParams;
  const nextUrl =
    params?.next && params.next.startsWith("/") ? params.next : "/user/dashboard";
  const initialPhone = extractMobileFromParams(params?.mobile, params?.next);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src={blacklogo} alt="Aapka Credit" className="h-8 w-auto" priority />
          <span className="font-extrabold text-xl tracking-tight text-slate-900">
            Aapka<span className="text-blue-600">Credit</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Website
        </Link>
      </div>

      <div className="max-w-4xl w-full mx-auto my-8">
        <div className="grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-sm">
          {/* Left Institutional Highlights */}
          <div className="md:col-span-5 bg-slate-900 text-white p-7 sm:p-9 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Borrower Self-Service Portal
              </div>
              <h1 className="text-2xl font-bold tracking-tight leading-snug">
                Fast Paperless Credit & Full Account Control
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Enter your mobile number to sign in. Existing customers are automatically directed to their active loans, repayments, or pending application.
              </p>
            </div>

            <ul className="space-y-3 text-xs text-slate-200">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Apply for a new instant personal or business loan up to ₹5,00,000</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Resume pending KYC, KFS acceptance, eSign & instant disbursal</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Manage KYC profile, bank accounts, EMIs & authorized devices</span>
              </li>
            </ul>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>RBI Digital Lending Compliant</span>
              <span className="font-mono text-emerald-400">HTTPS · TLS 1.3</span>
            </div>
          </div>

          {/* Right Form */}
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <CustomerLoginForm
              redirectTo={nextUrl}
              initialPhone={initialPhone}
            />
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-500 py-2">
        © {new Date().getFullYear()} Aapka Credit (Prism Cosmic Private Limited). All rights reserved.
      </div>
    </div>
  );
}
