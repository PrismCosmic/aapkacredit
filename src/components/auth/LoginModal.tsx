"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShieldCheck } from "lucide-react";
import { CustomerLoginForm } from "./CustomerLoginForm";

interface LoginModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  redirectTo?: string;
}

export function LoginModal({
  isOpen,
  onOpenChange,
  redirectTo = "/user/dashboard",
}: LoginModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 overflow-hidden border-0 bg-transparent shadow-2xl sm:max-w-3xl">
        <div className="flex w-full flex-col md:flex-row rounded-3xl overflow-hidden bg-background">
          {/* Left Panel - Institutional Brand Graphic */}
          <div className="hidden md:flex md:w-[44%] flex-col justify-between relative bg-slate-900 p-8 text-white border-r border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="font-semibold tracking-tight text-base text-white">
                Aapka Credit
              </span>
            </div>

            <div className="space-y-3">
              <span className="inline-block px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 text-xs font-medium border border-slate-700">
                RBI Compliant Digital Lending
              </span>
              <h3 className="text-xl font-semibold leading-snug tracking-tight text-white">
                Borrower Portal & Instant Application
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Apply for a new loan in minutes, resume your active application, or manage your KYC, bank accounts, and EMIs.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <span>DigiLocker & CIBIL Enabled</span>
              <span className="text-emerald-400 font-mono">256-Bit TLS</span>
            </div>
          </div>

          {/* Right Panel - Shared CustomerLoginForm */}
          <div className="flex-1 p-6 sm:p-10 flex flex-col justify-center bg-card">
            <DialogTitle className="sr-only">Sign in to Aapka Credit</DialogTitle>
            <CustomerLoginForm
              redirectTo={redirectTo}
              onSuccess={() => onOpenChange(false)}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
