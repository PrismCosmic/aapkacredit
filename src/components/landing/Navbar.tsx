"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Menu, X, ArrowRight, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import blacklogo from "@/assets/blacklogo.svg";
import { cn } from "@/lib/utils";

const LoginModal = dynamic(
  () => import("@/components/auth/LoginModal").then((m) => m.LoginModal),
  { ssr: false }
);

const navLinks = [
  { label: "Personal Loan", href: "/personal-loan" },
  { label: "Business Loan", href: "/business-loan" },
  { label: "Education Loan", href: "/education-loan" },
  { label: "EMI Calculator", href: "/calculator" },
  { label: "How It Works", href: "/#how" },
  { label: "FAQs", href: "/#faq" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [redirectTo, setRedirectTo] = useState("/user/dashboard");

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => setScrolled(window.scrollY > 20);
    if (window.scrollY !== 0) {
      rafId = requestAnimationFrame(onScroll);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "1") {
      const next = params.get("next");
      if (next && next.startsWith("/")) {
        setRedirectTo(next);
      }
      setIsLoginModalOpen(true);
    }
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* ── Top Micro Announcement Bar ── */}
      <div className="bg-slate-900 text-slate-300 text-xs font-normal py-1.5 px-4 text-center flex items-center justify-center gap-2 border-b border-slate-800">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
        <span>RBI Regulated NBFC Lending Partners • 100% Paperless DigiLocker e-KYC • Instant Disbursal</span>
      </div>

      {/* ── Main Navigation ── */}
      <nav
        className={cn(
          "w-full transition-colors duration-200 bg-white border-b",
          scrolled ? "py-2.5 shadow-xs border-slate-200" : "py-3 border-slate-200/80"
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <Image src={blacklogo} alt="Aapka Credit Logo" className="h-8 w-auto" priority />
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              Aapka<span className="text-blue-600">Credit</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-sm font-semibold text-slate-600 hover:text-blue-600 transition"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right Action CTAs */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/user/apply/status"
              className="px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-blue-600 transition"
            >
              Track Application
            </Link>

            <Link
              href="/user/login"
              className="px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-blue-600 transition"
            >
              User Login
            </Link>

            <Link
              href="/user/apply"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-xs active:scale-98"
            >
              <span>Apply Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            className="p-2 text-slate-700 lg:hidden rounded-lg hover:bg-slate-100 transition"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Drawer */}
        {open && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-3 shadow-xl">
            <div className="flex flex-col space-y-2">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="px-3 py-2 text-sm font-medium text-slate-700 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/user/apply/status"
                onClick={() => setOpen(false)}
                className="px-3 py-2 text-sm font-medium text-slate-700 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition"
              >
                Track Application
              </Link>
              <Link
                href="/user/login"
                onClick={() => setOpen(false)}
                className="px-3 py-2 text-sm font-medium text-slate-700 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition"
              >
                Borrower Portal Login
              </Link>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/user/apply"
                onClick={() => setOpen(false)}
                className="w-full py-3 bg-blue-600 text-white text-center font-bold text-sm rounded-xl shadow-xs"
              >
                Apply Now
              </Link>
            </div>
          </div>
        )}
      </nav>

      {isLoginModalOpen ? (
        <LoginModal
          isOpen={isLoginModalOpen}
          onOpenChange={setIsLoginModalOpen}
          redirectTo={redirectTo}
        />
      ) : null}
    </header>
  );
}
