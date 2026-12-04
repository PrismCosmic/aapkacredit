"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Landmark,
  IndianRupee,
  Loader2,
  Sparkles,
  Upload,
  Check,
  Zap,
  Building2,
  Briefcase,
  FileCheck,
  User,
  CreditCard,
  Smartphone,
  Eye,
  Trash2,
  AlertCircle,
  Clock,
  Calendar,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { AapkaLoader } from "@/components/ui/AapkaLoader";
import { logClientAudit } from "@/lib/auditLogger";
import { getDeviceHeaders } from "@/lib/device";

const MIN_AMOUNT = 10000;
const MAX_AMOUNT = 500000;

const AMOUNT_PRESETS = [
  { label: "₹25K", value: 25000 },
  { label: "₹50K", value: 50000 },
  { label: "₹1 Lakh", value: 100000 },
  { label: "₹2.5 Lakhs", value: 250000 },
  { label: "₹5 Lakhs", value: 500000 },
];

const TENURE_OPTIONS = [
  { label: "3 Mo", value: 3 },
  { label: "6 Mo", value: 6 },
  { label: "9 Mo", value: 9 },
  { label: "12 Mo", value: 12 },
  { label: "18 Mo", value: 18 },
  { label: "24 Mo", value: 24 },
  { label: "36 Mo", value: 36 },
];

const LOAN_PURPOSES = [
  "Personal Needs",
  "Medical Emergency",
  "Debt Consolidation",
  "Home Renovation",
  "Business Growth",
  "Education",
  "Wedding / Family",
];

const EMPLOYMENT_TYPES = ["Salaried", "Self-Employed", "Business Owner"];

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const SALARY_MODES = ["Direct Bank Transfer", "Cheque", "Cash"];
const GENDERS = ["Male", "Female", "Other"];

const STEPS = [
  { num: 1, title: "Loan Offer", shortTitle: "Offer", icon: IndianRupee },
  { num: 2, title: "Identity & KYC", shortTitle: "KYC", icon: User },
  { num: 3, title: "Employment", shortTitle: "Income", icon: Briefcase },
  { num: 4, title: "Disbursal Bank", shortTitle: "Bank", icon: Landmark },
  { num: 5, title: "Sanction & Offer", shortTitle: "Sanction", icon: FileCheck },
];

const STORAGE_KEY = "aapkacredit_portal_apply_draft";

export default function ApplyLoanPage() {
  const router = useRouter();

  // Stepper State
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(150000);
  const [tenure, setTenure] = useState(12);
  const [scoreHint, setScoreHint] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [underwritingStage, setUnderwritingStage] = useState(0);
  const [existingLoanBanner, setExistingLoanBanner] = useState<{
    mode: string;
    loanId: string;
    status: string;
    amount?: number;
  } | null>(null);

  // Verification Flags
  const [isVerifyingPan, setIsVerifyingPan] = useState(false);
  const [isPanVerified, setIsPanVerified] = useState(false);
  const [isPanFormatValid, setIsPanFormatValid] = useState(false);
  const [isVerifyingBank, setIsVerifyingBank] = useState(false);
  const [isBankVerified, setIsBankVerified] = useState(false);
  const [isBankFormatValid, setIsBankFormatValid] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState({
    fullName: "",
    dob: "",
    gender: "Male",
    pan: "",
    aadhaar: "",
    pinCode: "",
    city: "",
    state: "",
    employmentType: "Salaried",
    employerName: "",
    monthlyIncome: "45000",
    salaryMode: "Direct Bank Transfer",
    experienceYears: "2",
    purpose: "Personal Needs",
    bankName: "",
    accountNumber: "",
    confirmAccountNumber: "",
    ifsc: "",
    agreeToTerms: true,
  });

  // Attached Docs
  const [docs, setDocs] = useState<{
    panFile: File | null;
    panPreview: string | null;
    bankFile: File | null;
    bankName: string | null;
  }>({
    panFile: null,
    panPreview: null,
    bankFile: null,
    bankName: null,
  });

  // Load Initial User & Draft
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const score = params.get("score");
    if (score && /^\d+$/.test(score)) {
      setScoreHint(score);
    }
    const qAmount = Number(params.get("amount"));
    if (Number.isFinite(qAmount) && qAmount >= MIN_AMOUNT && qAmount <= MAX_AMOUNT) {
      setAmount(qAmount);
    }
    const qTenure = Number(params.get("tenure"));
    if (TENURE_OPTIONS.some((t) => t.value === qTenure)) {
      setTenure(qTenure);
    }

    // Try loading cached draft from localStorage
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.amount) setAmount(parsed.amount);
        if (parsed.tenure) setTenure(parsed.tenure);
        if (parsed.step && parsed.step < 5) setStep(parsed.step);
        if (parsed.formData) {
          setFormData((prev) => ({ ...prev, ...parsed.formData }));
          if (parsed.formData.pan && /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(parsed.formData.pan)) {
            setIsPanVerified(true);
          }
        }
      }
    } catch {
      // Ignore cache load errors
    }

    // Pre-fill user profile & check existing application/loan state
    fetch("/api/portal/users/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const u = json?.data;
        if (!u) return;
        setFormData((prev) => ({
          ...prev,
          fullName: prev.fullName || u.full_name || "",
          dob: prev.dob || u.dob || "",
          gender: prev.gender || u.gender || "Male",
          pan: prev.pan || u.pan_number || "",
          aadhaar: prev.aadhaar || u.aadhar_number || "",
          bankName: prev.bankName || u.bank_name || "",
          accountNumber: prev.accountNumber || u.bank_account || "",
          confirmAccountNumber: prev.confirmAccountNumber || u.bank_account || "",
          ifsc: prev.ifsc || u.ifsc_code || "",
        }));
        if (u.pan_number) setIsPanVerified(true);
      })
      .catch(() => {});

    fetch("/api/portal/loans/dashboard-summary")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const summary = json?.data ?? json;
        if (!summary) return;
        const mode = String(summary.mode || "").toUpperCase();
        const loan = summary.loan;
        if (
          loan?.id &&
          ["APPLICATION_IN_PROGRESS", "ACTIVE", "OVERDUE"].includes(mode)
        ) {
          setExistingLoanBanner({
            mode,
            loanId: String(loan.id),
            status: String(loan.status || loan.current_step || mode),
            amount: Number(loan.approved_amount || loan.requested_amount || 0),
          });
        }
      })
      .catch(() => {});

    // Initial audit log
    logClientAudit({
      action: "LOAN_PORTAL_OPENED",
      stepName: "STEP_1_CONFIG",
      metadata: { initial_amount: 150000, initial_tenure: 12 },
    });
  }, []);

  // Save progress draft on step or data update
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          step,
          amount,
          tenure,
          formData,
        })
      );
    } catch {
      // Ignore localStorage errors
    }
  }, [step, amount, tenure, formData]);

  // Financial Calculations
  const monthlyRate = 13.5 / 12 / 100;
  const emi = useMemo(() => {
    return Math.round(
      (amount * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
        (Math.pow(1 + monthlyRate, tenure) - 1)
    );
  }, [amount, tenure, monthlyRate]);

  const totalRepayment = emi * tenure;
  const totalInterest = totalRepayment - amount;
  const processingFee = Math.round(amount * 0.025 * 1.18); // 2.5% + 18% GST
  const netDisbursed = amount - processingFee;

  // Real-time PAN Format Validation & API Verification
  const handleVerifyPan = async () => {
    const cleanPan = formData.pan.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      toast.error("Please enter a valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }

    setIsVerifyingPan(true);
    try {
      const res = await fetch("/api/portal/onboarding/kyc/pan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getDeviceHeaders(),
        },
        body: JSON.stringify({ pan_number: cleanPan }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success !== false) {
        setIsPanVerified(true);
        if (json.data?.full_name && !formData.fullName) {
          setFormData((prev) => ({ ...prev, fullName: json.data.full_name }));
        }
        toast.success(`PAN Verified: ${json.data?.full_name || cleanPan}`);

        logClientAudit({
          action: "KYC_PAN_VERIFIED",
          stepName: "STEP_2_KYC",
          details: `PAN verified: ${cleanPan.slice(0, 2)}***${cleanPan.slice(-2)}`,
          metadata: { pan_masked: `${cleanPan.slice(0, 2)}***${cleanPan.slice(-2)}` },
        });
      } else {
        toast.error(json.message || json.detail || "PAN verification failed. Please check PAN number.");
      }
    } catch {
      toast.error("Unable to reach PAN verification gateway. Please retry.");
    } finally {
      setIsVerifyingPan(false);
    }
  };

  // Real-time Bank ₹1 Penny Drop Verification
  const handleVerifyBank = async () => {
    const cleanAcc = formData.accountNumber.replace(/\D/g, "");
    const cleanConfirm = formData.confirmAccountNumber.replace(/\D/g, "");
    const cleanIfsc = formData.ifsc.trim().toUpperCase();

    if (cleanAcc.length < 9 || cleanAcc.length > 18) {
      toast.error("Please enter a valid bank account number (9–18 digits)");
      return;
    }
    if (cleanAcc !== cleanConfirm) {
      toast.error("Account numbers do not match. Please verify.");
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      toast.error("Please enter a valid 11-character IFSC code (e.g. HDFC0001234)");
      return;
    }

    setIsVerifyingBank(true);
    try {
      const res = await fetch("/api/portal/financials/bank/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getDeviceHeaders(),
        },
        body: JSON.stringify({
          account_number: cleanAcc,
          ifsc_code: cleanIfsc,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success !== false) {
        setIsBankVerified(true);
        toast.success("Bank Account Verified via ₹1 Penny Drop!");

        logClientAudit({
          action: "BANK_PENNY_DROP_VERIFIED",
          stepName: "STEP_4_BANK",
          details: `Bank verified: IFSC ${cleanIfsc}`,
          metadata: { ifsc: cleanIfsc, account_masked: `••••${cleanAcc.slice(-4)}` },
        });
      } else {
        toast.error(json.message || json.detail || "Bank account verification failed. Please check account details.");
      }
    } catch {
      toast.error("Unable to reach bank verification gateway. Please retry.");
    } finally {
      setIsVerifyingBank(false);
    }
  };

  // Step Validation Handlers
  const validateStep1 = () => {
    if (amount < MIN_AMOUNT || amount > MAX_AMOUNT) {
      toast.error(`Please select a loan amount between ₹${MIN_AMOUNT.toLocaleString()} and ₹${MAX_AMOUNT.toLocaleString()}`);
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      toast.error("Please enter your legal name as per your PAN card.");
      return false;
    }
    const cleanPan = formData.pan.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      toast.error("Please enter a valid 10-character PAN (e.g. ABCDE1234F).");
      return false;
    }
    const cleanAadhaar = formData.aadhaar.replace(/\D/g, "");
    if (!/^\d{12}$/.test(cleanAadhaar)) {
      toast.error("Please enter a valid 12-digit Aadhaar number.");
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.employerName.trim()) {
      toast.error("Please enter your Employer / Business name.");
      return false;
    }
    const incomeNum = Number(formData.monthlyIncome.replace(/\D/g, ""));
    if (!incomeNum || incomeNum < 10000) {
      toast.error("Minimum monthly income must be at least ₹10,000.");
      return false;
    }
    return true;
  };

  const validateStep4 = () => {
    if (!formData.bankName.trim()) {
      toast.error("Please enter your Bank Name.");
      return false;
    }
    const cleanAcc = formData.accountNumber.replace(/\D/g, "");
    const cleanConfirm = formData.confirmAccountNumber.replace(/\D/g, "");
    if (cleanAcc.length < 9 || cleanAcc.length > 18) {
      toast.error("Please enter a valid bank account number (9–18 digits).");
      return false;
    }
    if (cleanAcc !== cleanConfirm) {
      toast.error("Bank account numbers do not match.");
      return false;
    }
    const cleanIfsc = formData.ifsc.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      toast.error("Please enter a valid 11-character IFSC code (e.g. HDFC0001234).");
      return false;
    }
    return true;
  };

  // Step Navigation with Telemetry Logging
  const handleNextStep = (targetStep: number) => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    if (step === 4 && !validateStep4()) return;

    // When advancing to Step 5 (Underwriting), trigger simulated decision sequence
    if (targetStep === 5) {
      setUnderwritingStage(1);
      setTimeout(() => setUnderwritingStage(2), 700);
      setTimeout(() => setUnderwritingStage(3), 1500);
    }

    setStep(targetStep);
    window.scrollTo({ top: 0, behavior: "smooth" });

    logClientAudit({
      action: `LOAN_PORTAL_STEP_${targetStep}_VIEWED`,
      stepName: `STEP_${targetStep}`,
      metadata: {
        step: targetStep,
        amount,
        tenure,
        employment: formData.employmentType,
        pan_verified: isPanVerified,
        bank_verified: isBankVerified,
      },
    });
  };

  // Final Submission to Underwriting Engine
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2() || !validateStep4()) return;
    if (!formData.agreeToTerms) {
      toast.error("Please accept the terms and Key Fact Statement disclosure.");
      return;
    }

    setIsSubmitting(true);
    try {
      const deviceHeaders = getDeviceHeaders();

      // 1. Create Loan Application
      const applyRes = await fetch("/api/portal/loans/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...deviceHeaders,
        },
        body: JSON.stringify({
          requested_amount: amount,
          name: formData.fullName.trim(),
          pan_number: formData.pan.trim().toUpperCase(),
          aadhaar_number: formData.aadhaar.replace(/\D/g, ""),
          purpose: formData.purpose,
        }),
      });
      const applyJson = await applyRes.json().catch(() => ({}));
      if (!applyRes.ok || applyJson?.success === false || !applyJson?.data?.loan_id) {
        throw new Error(applyJson?.message || "Failed to initiate loan application.");
      }

      const loanId: string = applyJson.data.loan_id;

      // 2. Submit Complete KYC & Bank Details
      const kycRes = await fetch(`/api/portal/loans/${encodeURIComponent(loanId)}/kyc`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...deviceHeaders,
        },
        body: JSON.stringify({
          aadhaar_number: formData.aadhaar.replace(/\D/g, ""),
          pan_number: formData.pan.trim().toUpperCase(),
          bank_account: formData.accountNumber.replace(/\D/g, ""),
          ifsc_code: formData.ifsc.trim().toUpperCase(),
        }),
      });
      const kycJson = await kycRes.json().catch(() => ({}));
      if (!kycRes.ok || kycJson?.success === false) {
        toast.warning(kycJson?.message || "Application created, but KYC verification requires review.");
      }

      // 3. Optional Document Uploads
      if (docs.panFile) {
        const fd = new FormData();
        fd.append("file", docs.panFile);
        await fetch("/api/portal/documents/PAN", {
          method: "POST",
          headers: { ...deviceHeaders },
          body: fd,
        }).catch(() => {});
      }
      if (docs.bankFile) {
        const fd = new FormData();
        fd.append("file", docs.bankFile);
        await fetch("/api/portal/documents/BANK_STATEMENT", {
          method: "POST",
          headers: { ...deviceHeaders },
          body: fd,
        }).catch(() => {});
      }

      // Audit Log Submission
      await logClientAudit({
        action: "LOAN_APPLICATION_SUBMITTED",
        module: "LOANS",
        entityId: loanId,
        stepName: "SUBMITTED",
        details: `Loan application for ₹${amount.toLocaleString("en-IN")} submitted for underwriting`,
        metadata: {
          loan_id: loanId,
          amount,
          tenure,
          monthly_emi: emi,
          purpose: formData.purpose,
        },
      });

      // Clear draft on success
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}

      toast.success("Application successfully submitted for underwriting!");
      router.push(`/user/apply/status?loan_id=${encodeURIComponent(loanId)}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to submit application.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto pb-24 md:pb-12 space-y-6 animate-in fade-in duration-300">
      {existingLoanBanner && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            existingLoanBanner.mode === "OVERDUE"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : "bg-blue-50 border-blue-200 text-blue-950"
          }`}
        >
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-blue-600" />
              {existingLoanBanner.mode === "APPLICATION_IN_PROGRESS"
                ? "You already have a loan application in progress"
                : existingLoanBanner.mode === "OVERDUE"
                ? "You have an overdue loan installment"
                : "You already have an active AapkaCredit loan"}
            </p>
            <p className="text-xs opacity-80">
              Loan #{existingLoanBanner.loanId.slice(0, 8).toUpperCase()} • Status:{" "}
              {existingLoanBanner.status.replace(/_/g, " ")}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={
                existingLoanBanner.mode === "APPLICATION_IN_PROGRESS"
                  ? `/user/apply/status?loan_id=${encodeURIComponent(existingLoanBanner.loanId)}`
                  : "/user/dashboard"
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
            >
              {existingLoanBanner.mode === "APPLICATION_IN_PROGRESS"
                ? "Resume Application"
                : "Go to Dashboard"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setExistingLoanBanner(null)}
              className="px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-white/60 transition"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* ── Mobile & Desktop App-Style Header ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-semibold text-blue-600 block leading-none">
                AapkaCredit Fast-Track
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                Instant Personal Loan
              </h1>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-mono tabular-nums font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              Step {step} of 5
            </span>
          </div>
        </div>

        {/* ── Animated Progress Bar ── */}
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        {/* ── Desktop Horizontal Stepper ── */}
        <div className="hidden sm:flex items-center justify-between text-xs">
          {STEPS.map((s) => {
            const isDone = step > s.num;
            const isCurrent = step === s.num;
            return (
              <div
                key={s.num}
                onClick={() => {
                  if (isDone) handleNextStep(s.num);
                }}
                className={`flex items-center gap-1.5 ${
                  isDone
                    ? "text-emerald-700 cursor-pointer font-medium"
                    : isCurrent
                    ? "text-blue-600 font-semibold"
                    : "text-slate-400"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono ${
                    isDone
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : isCurrent
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : s.num}
                </div>
                <span>{s.shortTitle}</span>
              </div>
            );
          })}
        </div>

        {scoreHint && (
          <div className="mt-3 flex items-center gap-2 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Pre-qualified CIBIL score: <strong className="font-mono">{scoreHint}</strong>. Fast-track underwriting is active.
            </span>
          </div>
        )}
      </div>

      {/* ── Step Body Card ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-xs">
        {/* ══════════════════════════════════════════════════════════════
            STEP 1: LOAN REQUIREMENT & EMI CALCULATOR
            ══════════════════════════════════════════════════════════════ */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1">
                Step 1 of 5
              </span>
              <h2 className="text-xl font-bold text-slate-900">Configure Your Loan</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust amount and repayment tenure to find an EMI suited for your monthly budget.
              </p>
            </div>

            {/* Big Amount Card */}
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-4">
              <span className="text-xs text-slate-500 font-medium block">Selected Loan Amount</span>
              <div className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
                ₹{amount.toLocaleString("en-IN")}
              </div>

              {/* Slider */}
              <input
                type="range"
                min={MIN_AMOUNT}
                max={MAX_AMOUNT}
                step={5000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />

              {/* Presets */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {AMOUNT_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setAmount(p.value)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
                      amount === p.value
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tenure Selector */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-700 block">
                Select Repayment Tenure
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {TENURE_OPTIONS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTenure(t.value)}
                    className={`py-2.5 rounded-xl text-xs font-mono font-semibold transition text-center border ${
                      tenure === t.value
                        ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Purpose Selector */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-700 block">
                Primary Purpose of Loan
              </label>
              <div className="flex flex-wrap gap-2">
                {LOAN_PURPOSES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, purpose: p }))}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium transition border ${
                      formData.purpose === p
                        ? "bg-blue-50 text-blue-700 border-blue-300 font-semibold"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Financial Breakdown Card */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200/80 text-xs">
              <div className="pb-3 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Estimated Monthly EMI</span>
                <span className="text-xl font-bold font-mono tabular-nums text-blue-600">
                  ₹{emi.toLocaleString("en-IN")}
                  <span className="text-xs font-normal text-slate-500 ml-1">/mo</span>
                </span>
              </div>
              <div className="py-2 flex items-center justify-between text-slate-500">
                <span>Indicative Interest Rate</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  13.5% p.a.
                </span>
              </div>
              <div className="py-2 flex items-center justify-between text-slate-500">
                <span>Total Interest Payable</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  ₹{totalInterest.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="pt-2 flex items-center justify-between text-slate-500">
                <span>Net Disbursed Amount (after 2.5% fee + GST)</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  ₹{netDisbursed.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 2: PERSONAL IDENTITY & e-KYC (PAN & AADHAAR)
            ══════════════════════════════════════════════════════════════ */}
        {step === 2 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1">
                Step 2 of 5
              </span>
              <h2 className="text-xl font-bold text-slate-900">Identity & e-KYC Details</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                RBI-mandated KYC verification. Data is encrypted using 256-bit TLS protocols.
              </p>
            </div>

            {/* Legal Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                Full Legal Name <span className="text-slate-400">(as per PAN Card)</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                placeholder="e.g. Ramesh Kumar Sharma"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            {/* PAN with Instant Verification Button */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Permanent Account Number (PAN)</label>
                {isPanVerified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" /> NSDL/UTI Verified
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">10 characters</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={10}
                  value={formData.pan}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setFormData((prev) => ({ ...prev, pan: val }));
                    setIsPanVerified(false);
                    setIsPanFormatValid(PAN_REGEX.test(val));
                  }}
                  placeholder="ABCDE1234F"
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm tracking-wider uppercase text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
                <div className="text-xs text-slate-500 mt-1">
                  {formData.pan.length > 0 ? `${formData.pan.length}/10 chars` : "10 chars"}
                  {formData.pan.length > 0 && formData.pan.length < 10 && " — incomplete"}
                </div>
                <button
                  type="button"
                  disabled={isVerifyingPan || isPanVerified || !isPanFormatValid || formData.pan.length < 10}
                  onClick={handleVerifyPan}
                  className="px-4 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition disabled:opacity-50 shrink-0"
                >
                  {isVerifyingPan ? <Loader2 className="w-4 h-4 animate-spin" /> : isPanVerified ? "Verified" : "Verify PAN"}
                </button>
              </div>
            </div>

            {/* Aadhaar Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                Aadhaar Number <span className="text-slate-400">(12 Digits)</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={formData.aadhaar
                  .replace(/\D/g, "")
                  .replace(/(\d{4})(?=\d)/g, "$1 ")}
                onChange={(e) => {
                  const clean = e.target.value.replace(/\D/g, "").slice(0, 12);
                  setFormData((prev) => ({ ...prev, aadhaar: clean }));
                }}
                placeholder="XXXX XXXX XXXX"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm tracking-widest text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              />
              <div className="text-xs text-slate-500 mt-1">
                {formData.aadhaar.length > 0 ? `${formData.aadhaar.length}/12 digits` : "12 digits"}
              </div>
            </div>

            {/* DOB & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Date of Birth</label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData((prev) => ({ ...prev, dob: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Gender</label>
                <div className="grid grid-cols-3 gap-2">
                  {GENDERS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, gender: g }))}
                      className={`h-11 rounded-xl text-xs font-medium transition border ${
                        formData.gender === g
                          ? "bg-blue-50 text-blue-700 border-blue-300 font-semibold"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Pin Code with Auto City/State */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">PIN Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={formData.pinCode}
                  onChange={(e) => {
                    const cleanPin = e.target.value.replace(/\D/g, "");
                    setFormData((prev) => ({ ...prev, pinCode: cleanPin }));
                  }}
                  placeholder="560001"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="Bengaluru"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">State</label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => setFormData((prev) => ({ ...prev, state: e.target.value }))}
                  placeholder="Karnataka"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 3: PROFESSIONAL & EMPLOYMENT DETAILS
            ══════════════════════════════════════════════════════════════ */}
        {step === 3 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1">
                Step 3 of 5
              </span>
              <h2 className="text-xl font-bold text-slate-900">Employment & Income</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Underwriters verify affordability based on monthly income stability.
              </p>
            </div>

            {/* Employment Type */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-700 block">Employment Category</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {EMPLOYMENT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, employmentType: type }))}
                    className={`p-3.5 rounded-xl text-left border transition ${
                      formData.employmentType === type
                        ? "bg-blue-50 border-blue-300 text-blue-900 font-semibold shadow-2xs"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Briefcase className="w-4 h-4 text-blue-600 mb-1.5" />
                    <span className="text-sm block">{type}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Employer / Business Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                {formData.employmentType === "Salaried" ? "Employer / Company Name" : "Business / Firm Name"}
              </label>
              <input
                type="text"
                value={formData.employerName}
                onChange={(e) => setFormData((prev) => ({ ...prev, employerName: e.target.value }))}
                placeholder="e.g. Infosys Ltd / ABC Retail Store"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            {/* Monthly In-Hand Income */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Monthly Net In-Hand Income</label>
                <span className="text-xs font-mono font-bold text-slate-900">
                  ₹{Number(formData.monthlyIncome.replace(/\D/g, "") || 0).toLocaleString("en-IN")} / mo
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  ₹
                </span>
                <div className="text-xs text-slate-500 mt-1">
                  {formData.monthlyIncome.length > 0 ? `${formData.monthlyIncome.length}/5 digits (min ₹10K)` : "5 digits (min ₹10K)"}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formData.monthlyIncome}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      monthlyIncome: e.target.value.replace(/\D/g, ""),
                    }))
                  }
                  placeholder="45000"
                  className="w-full h-11 pl-8 pr-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            {/* Salary Mode */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Salary / Income Mode</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SALARY_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, salaryMode: mode }))}
                    className={`h-11 px-3 rounded-xl text-xs font-medium transition border text-center ${
                      formData.salaryMode === mode
                        ? "bg-blue-50 text-blue-700 border-blue-300 font-semibold"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 4: DISBURSAL BANK & PENNY DROP VERIFICATION
            ══════════════════════════════════════════════════════════════ */}
        {step === 4 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1">
                Step 4 of 5
              </span>
              <h2 className="text-xl font-bold text-slate-900">Disbursal Bank Account</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                The sanctioned loan amount will be transferred directly to this account via 24x7 IMPS.
              </p>
            </div>

            {/* Bank Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Bank Name</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => setFormData((prev) => ({ ...prev, bankName: e.target.value }))}
                placeholder="e.g. HDFC Bank, ICICI Bank, State Bank of India"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            {/* Account Number & Confirm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Bank Account Number</label>
                <div className="text-xs text-slate-500 mt-1">
                  {formData.accountNumber.length > 0 ? `${formData.accountNumber.length}/9–18 digits` : "9–18 digits"}
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  value={formData.accountNumber}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      accountNumber: e.target.value.replace(/\D/g, ""),
                    }));
                    setIsBankVerified(false);
                  }}
                  placeholder="Enter Account Number"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Confirm Account Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formData.confirmAccountNumber}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      confirmAccountNumber: e.target.value.replace(/\D/g, ""),
                    }));
                    setIsBankVerified(false);
                  }}
                  placeholder="Re-enter Account Number"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            {/* IFSC Code with Verify Button */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Bank IFSC Code</label>
                {isBankVerified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" /> ₹1 Penny Drop Verified
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={11}
                  value={formData.ifsc}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setFormData((prev) => ({ ...prev, ifsc: val }));
                    setIsBankVerified(false);
                    setIsBankFormatValid(IFSC_REGEX.test(val));
                  }}
                  placeholder="HDFC0001234"
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono text-sm tracking-wider uppercase text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
                />
                <div className="text-xs text-slate-500 mt-1">
                  {formData.ifsc.length > 0 ? `${formData.ifsc.length}/11 characters` : "11 characters"}
                  {formData.ifsc.length > 0 && !IFSC_REGEX.test(formData.ifsc) && " (expected format: HHH0SSSXXX)"}
                </div>
                <button
                  type="button"
                  disabled={isVerifyingBank || isBankVerified || !isBankFormatValid || formData.ifsc.length < 11}
                  onClick={handleVerifyBank}
                  className="px-4 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition disabled:opacity-50 shrink-0"
                >
                  {isVerifyingBank ? <Loader2 className="w-4 h-4 animate-spin" /> : isBankVerified ? "Verified" : "Verify Account"}
                </button>
              </div>
            </div>

            {/* Document Upload Cards */}
            <div className="pt-2 space-y-3">
              <span className="text-xs font-semibold text-slate-700 block">
                Verification Documents <span className="text-slate-400 font-normal">(Optional for faster approval)</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* PAN File */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <span className="font-medium text-slate-900 block truncate">
                        {docs.panFile ? docs.panFile.name : "PAN Card Photo"}
                      </span>
                      <span className="text-[11px] text-slate-500">JPG, PNG or PDF (&lt;5MB)</span>
                    </div>
                  </div>

                  <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-100 transition shrink-0">
                    {docs.panFile ? "Change" : "Upload"}
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setDocs((prev) => ({
                            ...prev,
                            panFile: file,
                            panPreview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
                          }));
                          toast.success("PAN image attached");
                        }
                      }}
                    />
                  </label>
                </div>

                {/* Bank Statement File */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Landmark className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <span className="font-medium text-slate-900 block truncate">
                        {docs.bankFile ? docs.bankFile.name : "Bank Statement / Slip"}
                      </span>
                      <span className="text-[11px] text-slate-500">Last 3 months PDF</span>
                    </div>
                  </div>

                  <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-100 transition shrink-0">
                    {docs.bankFile ? "Change" : "Upload"}
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setDocs((prev) => ({
                            ...prev,
                            bankFile: file,
                            bankName: file.name,
                          }));
                          toast.success("Bank statement attached");
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 5: AUTOMATED UNDERWRITING & SANCTION OFFER
            ══════════════════════════════════════════════════════════════ */}
        {step === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1">
                Step 5 of 5
              </span>
              <h2 className="text-xl font-bold text-slate-900">Digital Sanction & Agreement</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review your sanctioned loan terms and statutory Key Fact Statement before disbursal.
              </p>
            </div>

            {/* Underwriting Simulation Bar */}
            {underwritingStage < 3 && (
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center gap-4">
                <AapkaLoader size="sm" className="shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-blue-950">
                    <span>
                      {underwritingStage === 1
                        ? "Verifying credit bureau records & PAN..."
                        : "Calculating debt-to-income and credit limit..."}
                    </span>
                    <span className="font-mono">{underwritingStage === 1 ? "45%" : "85%"}</span>
                  </div>
                  <div className="w-full h-1.5 bg-blue-200/80 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-700"
                      style={{ width: underwritingStage === 1 ? "45%" : "85%" }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Sanction Letter Box */}
            <div className="p-5 rounded-xl bg-slate-900 text-white space-y-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-xs font-medium border border-blue-400/30 mb-2">
                    Pre-Approved Sanction Offer
                  </span>
                  <p className="text-xs text-slate-400">Approved Loan Amount</p>
                  <p className="text-3xl font-bold font-mono tabular-nums text-white mt-0.5">
                    ₹{amount.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-slate-400">Monthly EMI</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-blue-400 mt-0.5">
                    ₹{emi.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Tenure</span>
                  <span className="font-semibold font-mono text-slate-200">{tenure} Months</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Interest Rate</span>
                  <span className="font-semibold font-mono text-emerald-400">13.5% p.a.</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Net Disbursal</span>
                  <span className="font-semibold font-mono text-slate-200">₹{netDisbursed.toLocaleString("en-IN")}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Transfer Mode</span>
                  <span className="font-semibold text-slate-200">24x7 IMPS</span>
                </div>
              </div>
            </div>

            {/* Statutory KFS Summary Box */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                RBI Key Fact Statement (KFS) Statutory Guarantee
              </div>
              <p className="text-slate-600 leading-relaxed">
                By submitting, you authorize AapkaCredit Regulated NBFC Partners to pull bureau scores, verify bank account credentials, and prepare the digital loan agreement for execution. Zero prepayment penalties after first EMI.
              </p>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.agreeToTerms}
                  onChange={(e) => setFormData((prev) => ({ ...prev, agreeToTerms: e.target.checked }))}
                  className="mt-0.5 w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-slate-700 text-xs">
                  I agree to the Digital Lending Fair Practice Code, CIBIL consent, and authorize IMPS disbursement to my verified bank account.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            DESKTOP FOOTER ACTIONS (HIDDEN ON SMALL MOBILE)
            ══════════════════════════════════════════════════════════════ */}
        <div className="hidden md:flex items-center justify-between pt-6 border-t border-slate-200">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => handleNextStep(step - 1)}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={() => handleNextStep(step + 1)}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-2 transition shadow-xs"
            >
              Continue to {STEPS[step]?.shortTitle || "Next"} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || !formData.agreeToTerms}
              onClick={handleSubmit}
              className="px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-2 transition shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting Application...
                </>
              ) : (
                <>
                  Submit & Get Sanctioned <CheckCircle2 className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          STICKY MOBILE BOTTOM BAR (MOBILE APP TOUCH TARGETS)
          ══════════════════════════════════════════════════════════════ */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 shadow-lg flex items-center gap-2.5">
        {step > 1 && (
          <button
            type="button"
            onClick={() => handleNextStep(step - 1)}
            disabled={isSubmitting}
            className="h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {step < 5 ? (
          <button
            type="button"
            onClick={() => handleNextStep(step + 1)}
            className="flex-1 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-xs transition"
          >
            Continue to {STEPS[step]?.shortTitle}
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={isSubmitting || !formData.agreeToTerms}
            onClick={handleSubmit}
            className="flex-1 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-xs transition disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
              </>
            ) : (
              <>
                Submit &amp; Get Sanctioned <CheckCircle2 className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
