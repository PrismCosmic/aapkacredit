"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "@/components/ui/input-otp";
import {
  ShieldCheck,
  ArrowRight,
  Loader2,
  KeyRound,
  Sparkles,
  Lock,
  Smartphone,
  UserCheck,
  UserPlus,
} from "lucide-react";
import {
  checkMobileAction,
  customerLoginAction,
  customerLoginWithPinAction,
  sendOtpAction,
} from "@/app/actions/customer-auth";
import { getClientDeviceTelemetry } from "@/lib/device";

interface CustomerLoginFormProps {
  redirectTo?: string;
  initialPhone?: string;
  onSuccess?: () => void;
  titleClassName?: string;
}

export function CustomerLoginForm({
  redirectTo = "/user/dashboard",
  initialPhone = "",
  onSuccess,
  titleClassName = "text-2xl sm:text-3xl font-bold tracking-tight text-foreground",
}: CustomerLoginFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp" | "pin">("phone");
  const [phone, setPhone] = useState(initialPhone.replace(/\D/g, "").slice(-10));
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [accountStatus, setAccountStatus] = useState<{
    checkedPhone: string;
    exists: boolean;
    hasPin: boolean;
  } | null>(null);
  const [checkingPhone, setCheckingPhone] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Automatically check whether 10-digit mobile number is existing or new
  useEffect(() => {
    if (!/^[6-9]\d{9}$/.test(phone)) {
      if (accountStatus) setAccountStatus(null);
      return;
    }
    if (accountStatus?.checkedPhone === phone) return;

    let cancelled = false;
    setCheckingPhone(true);
    checkMobileAction(phone).then((res) => {
      if (cancelled) return;
      setCheckingPhone(false);
      if (res.success) {
        setAccountStatus({
          checkedPhone: phone,
          exists: Boolean(res.exists),
          hasPin: Boolean(res.has_pin),
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [phone, accountStatus]);

  const safeRedirectTarget =
    redirectTo && redirectTo.startsWith("/") ? redirectTo : "/user/dashboard";

  const handleContinuePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number");
      return;
    }

    setIsLoading(true);
    setError("");

    let status = accountStatus?.checkedPhone === cleanPhone ? accountStatus : null;
    if (!status) {
      const check = await checkMobileAction(cleanPhone);
      if (check.success) {
        status = {
          checkedPhone: cleanPhone,
          exists: Boolean(check.exists),
          hasPin: Boolean(check.has_pin),
        };
        setAccountStatus(status);
      }
    }

    if (status?.hasPin) {
      setIsLoading(false);
      setStep("pin");
      return;
    }

    const device = getClientDeviceTelemetry();
    const result = await sendOtpAction(cleanPhone, device);
    setIsLoading(false);

    if (!result.success) {
      setError(result.error || "Failed to send OTP. Please try again.");
      return;
    }

    setResendCooldown(30);
    setStep("otp");
  };

  const handleSendOtpFallback = async () => {
    const cleanPhone = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return;

    setIsLoading(true);
    setError("");
    const device = getClientDeviceTelemetry();
    const result = await sendOtpAction(cleanPhone, device);
    setIsLoading(false);

    if (!result.success) {
      setError(result.error || "Failed to send OTP. Please try again.");
      return;
    }

    setResendCooldown(30);
    setStep("otp");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 6) {
      setError("Please enter the complete 6-digit OTP");
      return;
    }

    setIsLoading(true);
    setError("");

    const device = getClientDeviceTelemetry();
    const result = await customerLoginAction(
      phone,
      otp,
      referralCode,
      device,
      safeRedirectTarget
    );
    if (!result.success) {
      setIsLoading(false);
      setError(result.error || "Invalid or expired OTP. Please try again.");
      return;
    }

    setIsLoading(false);
    onSuccess?.();
    router.push(result.redirectTo || safeRedirectTarget);
    router.refresh();
  };

  const handlePinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError("Please enter your 4 to 6 digit security PIN");
      return;
    }

    setIsLoading(true);
    setError("");

    const device = getClientDeviceTelemetry();
    const result = await customerLoginWithPinAction(
      phone,
      pin,
      device,
      safeRedirectTarget
    );
    if (!result.success) {
      setIsLoading(false);
      setError(result.error || "Invalid PIN. Try again or use OTP.");
      return;
    }

    setIsLoading(false);
    onSuccess?.();
    router.push(result.redirectTo || safeRedirectTarget);
    router.refresh();
  };

  const resetToPhone = () => {
    setStep("phone");
    setOtp("");
    setPin("");
    setError("");
  };

  const isExisting = accountStatus?.exists ?? false;

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className={titleClassName}>
          {step === "phone"
            ? isExisting
              ? "Welcome back"
              : "Quick Verification"
            : step === "pin"
            ? "Enter Security PIN"
            : "Verify OTP"}
        </h2>
        <p className="text-sm text-muted-foreground mt-1.5">
          {step === "phone"
            ? "Enter your mobile number. We will check your account status and route you automatically."
            : step === "pin"
            ? `Existing account detected for +91 ${phone}. Enter your security PIN.`
            : `Enter the 6-digit code sent to +91 ${phone}`}
        </p>
      </div>

      {step === "phone" && (
        <form onSubmit={handleContinuePhone} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="customer-phone" className="text-sm font-semibold text-foreground">
              Mobile Number
            </label>
            <div className="flex items-center rounded-xl border border-input bg-background shadow-xs transition-all focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
              <div className="flex items-center pl-4 pr-3 text-muted-foreground font-semibold text-sm border-r border-border mr-2 h-7">
                +91
              </div>
              <input
                id="customer-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="Enter 10-digit mobile number"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, ""));
                  if (error) setError("");
                }}
                className="flex h-12 w-full bg-transparent pr-4 py-2 text-base font-medium tabular-nums placeholder:text-muted-foreground focus-visible:outline-none"
              />
            </div>

            {checkingPhone && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>Checking account status...</span>
              </div>
            )}

            {!checkingPhone && accountStatus?.checkedPhone === phone && (
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium border ${
                  accountStatus.exists
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-blue-50 border-blue-200 text-blue-800"
                }`}
              >
                {accountStatus.exists ? (
                  <>
                    <UserCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>
                      Existing account found
                      {accountStatus.hasPin
                        ? " — PIN enabled for instant sign-in."
                        : " — verify with OTP to load your loans & profile."}
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0 text-blue-600" />
                    <span>New applicant — verify OTP to check eligibility in 3 minutes.</span>
                  </>
                )}
              </div>
            )}

            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading || phone.length < 10}
            className="group flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <span>
                  {accountStatus?.hasPin ? "Continue with PIN" : "Send Secure OTP"}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-1">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>256-bit TLS encrypted & device audit protected</span>
          </div>
        </form>
      )}

      {step === "pin" && (
        <form onSubmit={handlePinLogin} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="customer-pin" className="text-sm font-semibold text-foreground">
              Security PIN (4–6 Digits)
            </label>
            <div className="flex items-center rounded-xl border border-input bg-background shadow-xs transition-all focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
              <div className="pl-4 pr-2 text-muted-foreground">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="customer-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, ""));
                  if (error) setError("");
                }}
                className="flex h-12 w-full bg-transparent pr-4 py-2 text-lg tracking-widest font-mono placeholder:text-muted-foreground focus-visible:outline-none"
              />
            </div>
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading || pin.length < 4}
            className="flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                <span>Sign In & Continue</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={handleSendOtpFallback}
              disabled={isLoading}
              className="font-semibold text-blue-600 hover:underline flex items-center gap-1"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Use OTP instead
            </button>
            <button
              type="button"
              onClick={resetToPhone}
              disabled={isLoading}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Change number
            </button>
          </div>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-full flex justify-center">
              <InputOTP
                maxLength={6}
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  if (error) setError("");
                }}
                disabled={isLoading}
                containerClassName="gap-1.5 sm:gap-3"
              >
                <InputOTPGroup>
                  <InputOTPSlot
                    index={0}
                    className="h-12 w-10 sm:h-13 sm:w-11 rounded-lg border-input bg-muted/30 text-lg font-bold shadow-xs"
                  />
                  <InputOTPSlot
                    index={1}
                    className="h-12 w-10 sm:h-13 sm:w-11 rounded-lg border-input bg-muted/30 text-lg font-bold shadow-xs"
                  />
                  <InputOTPSlot
                    index={2}
                    className="h-12 w-10 sm:h-13 sm:w-11 rounded-lg border-input bg-muted/30 text-lg font-bold shadow-xs"
                  />
                </InputOTPGroup>
                <InputOTPSeparator className="text-muted-foreground" />
                <InputOTPGroup>
                  <InputOTPSlot
                    index={3}
                    className="h-12 w-10 sm:h-13 sm:w-11 rounded-lg border-input bg-muted/30 text-lg font-bold shadow-xs"
                  />
                  <InputOTPSlot
                    index={4}
                    className="h-12 w-10 sm:h-13 sm:w-11 rounded-lg border-input bg-muted/30 text-lg font-bold shadow-xs"
                  />
                  <InputOTPSlot
                    index={5}
                    className="h-12 w-10 sm:h-13 sm:w-11 rounded-lg border-input bg-muted/30 text-lg font-bold shadow-xs"
                  />
                </InputOTPGroup>
              </InputOTP>
            </div>
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>

          {!isExisting && (
            <div className="space-y-1.5">
              <label htmlFor="referralCode" className="text-xs font-semibold text-muted-foreground">
                Referral Code (Optional)
              </label>
              <div className="flex items-center rounded-xl border border-input bg-background shadow-xs focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
                <div className="flex items-center pl-3.5 pr-2 text-muted-foreground border-r border-border mr-2 h-6">
                  <Sparkles className="h-4 w-4" />
                </div>
                <input
                  id="referralCode"
                  type="text"
                  placeholder="Enter referral code"
                  maxLength={12}
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  className="flex h-11 w-full bg-transparent pr-4 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none uppercase"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || otp.length < 6}
            className="flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                <span>Verify & Continue</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={handleSendOtpFallback}
              disabled={isLoading || resendCooldown > 0}
              className="font-semibold text-blue-600 hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : "Resend OTP"}
            </button>
            {accountStatus?.hasPin && (
              <button
                type="button"
                onClick={() => {
                  setStep("pin");
                  setError("");
                }}
                disabled={isLoading}
                className="font-semibold text-foreground hover:underline"
              >
                Sign in with PIN
              </button>
            )}
            <button
              type="button"
              onClick={resetToPhone}
              disabled={isLoading}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Change number
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
