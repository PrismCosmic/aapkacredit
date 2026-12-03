import Link from "next/link";
import {
  CreditCard,
  Calendar,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  AlertCircle,
  Wallet,
  FilePlus2,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import {
  fetchCustomerBankAccounts,
  fetchCustomerLoans,
  fetchCustomerMe,
  fetchCustomerNotifications,
  fetchDashboardSummary,
} from "@/lib/customerApi";
import { QuickProfileCard } from "@/components/portal/QuickProfileCard";

function formatINR(value: number | null | undefined) {
  const num = Number(value || 0);
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export default async function CustomerDashboardPage() {
  const [summaryRes, loansRes, notifRes, meRes, banksRes] = await Promise.all([
    fetchDashboardSummary(),
    fetchCustomerLoans(),
    fetchCustomerNotifications(),
    fetchCustomerMe(),
    fetchCustomerBankAccounts(),
  ]);

  const summary = summaryRes.data;
  const loans = loansRes.loans;
  const notifications = notifRes.notifications;
  const user = meRes.data ?? summary?.user ?? null;

  const bankAccounts = Array.isArray(banksRes.data?.bank_accounts)
    ? banksRes.data.bank_accounts
    : Array.isArray(banksRes.data)
    ? banksRes.data
    : [];

  const userName = user?.full_name || "Borrower";
  const mode = String(
    summary?.mode || (loans.length > 0 ? "ACTIVE" : "ACQUISITION")
  ).toUpperCase();
  const activeLoan = summary?.loan;
  const nextEmi = summary?.next_emi;
  const repaymentSummary = summary?.repayment_summary;
  const creditScore = summary?.credit_score_preview?.score ?? user?.credit_score;
  const creditBand = summary?.credit_score_preview?.band;

  const inProgressLoan = loans.find(
    (l) =>
      ![
        "DISBURSED",
        "ACTIVE",
        "OVERDUE",
        "CLOSED",
        "REJECTED",
        "CANCELLED",
        "COOLING_OFF_CANCELLED",
      ].includes((l.status || "").toUpperCase())
  );

  const outstanding =
    repaymentSummary?.outstanding_balance ??
    loans
      .filter((l) =>
        ["DISBURSED", "ACTIVE", "OVERDUE"].includes((l.status || "").toUpperCase())
      )
      .reduce((sum, l) => sum + Number(l.remaining || 0), 0);

  const totalSanctioned =
    activeLoan?.sanctioned_amount ??
    activeLoan?.approved_amount ??
    loans.reduce(
      (sum, l) => sum + Number(l.approved_amount || l.loan_amount || 0),
      0
    );

  const checkoutHref =
    activeLoan?.id && nextEmi?.amount
      ? `/user/checkout?loan_id=${encodeURIComponent(
          activeLoan.id
        )}&amount=${encodeURIComponent(String(nextEmi.amount))}&type=emi`
      : activeLoan?.id
      ? `/user/checkout?loan_id=${encodeURIComponent(activeLoan.id)}`
      : "/user/checkout";

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === "OVERDUE"
              ? "Your EMI is overdue — clear it now to avoid late fees and protect your credit score."
              : mode === "ACTIVE"
              ? "Your active loan account, repayment schedule, and quick actions are live."
              : inProgressLoan
              ? "You have an active loan application in progress — complete the next step anytime."
              : "You are eligible to apply for an instant paperless loan up to ₹5,00,000."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {nextEmi?.amount && (
            <Link
              href={checkoutHref}
              className={`px-4 py-2.5 rounded-xl text-white font-semibold shadow-xs transition-colors flex items-center gap-2 text-sm ${
                mode === "OVERDUE"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {mode === "OVERDUE" ? "Clear Overdue EMI" : "Pay EMI"} (
              {formatINR(nextEmi.amount)})
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          )}
          <Link
            href={inProgressLoan ? "/user/apply?new=1" : "/user/apply"}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs transition-colors flex items-center gap-2 text-sm"
          >
            <FilePlus2 className="w-4 h-4" />
            Apply for Loan
          </Link>
        </div>
      </div>

      {!summaryRes.ok && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{summaryRes.error || "Unable to fetch latest dashboard summary."}</span>
        </div>
      )}

      {/* Mode 1: OVERDUE Urgent Banner (Mobile App Overdue Mode Parity) */}
      {mode === "OVERDUE" && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Action Required • Payment Overdue
              </span>
              <h2 className="text-lg font-bold text-rose-950 dark:text-rose-100">
                Overdue Installment Due: {formatINR(nextEmi?.amount || outstanding)}
              </h2>
              <p className="text-xs text-rose-800 dark:text-rose-300">
                Clear your pending EMI immediately to keep your CIBIL profile healthy and avoid late charges.
              </p>
            </div>
          </div>
          <Link
            href={checkoutHref}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition"
          >
            Pay Overdue Now
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Mode 2: APPLICATION_IN_PROGRESS Action Card */}
      {inProgressLoan && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 dark:border-blue-900/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                In Progress
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                #{inProgressLoan.id.slice(0, 8).toUpperCase()}
              </span>
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                Stage: {(inProgressLoan.status || "SUBMITTED").replace(/_/g, " ")}
              </span>
            </div>
            <h2 className="text-lg font-bold text-foreground">
              Continue Your{" "}
              {formatINR(
                inProgressLoan.approved_amount ||
                  inProgressLoan.requested_amount ||
                  inProgressLoan.loan_amount
              )}{" "}
              Loan Application
            </h2>
            <p className="text-xs text-muted-foreground">
              Review sanction offer, accept KFS, complete Aadhaar eSign, or initiate instant bank disbursal.
            </p>
          </div>
          <Link
            href={`/user/apply/status?loan_id=${encodeURIComponent(inProgressLoan.id)}`}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition shadow-xs"
          >
            Complete Next Step
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Mode 3: ACQUISITION Pre-Qualified Offer Card (Mobile App Acquisition Mode Parity) */}
      {(mode === "ACQUISITION" || mode === "CLOSED") && !inProgressLoan && (
        <div className="rounded-2xl bg-slate-900 text-white p-6 sm:p-7 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Pre-Qualified Credit Line
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Get Instant Cash up to ₹5,00,000 in 3 Minutes
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              100% paperless KYC, transparent RBI Key Fact Statement, and direct IMPS disbursal to your verified bank account.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[25000, 50000, 100000, 250000].map((preset) => (
                <Link
                  key={preset}
                  href={`/user/apply?amount=${preset}&tenure=12`}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 border border-slate-700 text-xs font-semibold tabular-nums transition"
                >
                  Apply {formatINR(preset)}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <Link
              href="/user/apply"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
            >
              Start 5-Step Application
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Zero hidden fees • Instant approval check
            </span>
          </div>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Outstanding Balance</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-bold tabular-nums">{formatINR(outstanding)}</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {totalSanctioned > 0
                ? `Total sanctioned across portfolio: ${formatINR(totalSanctioned)}`
                : "No active balance currently"}
            </p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Next EMI Due</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-bold tabular-nums">
              {nextEmi?.amount ? formatINR(nextEmi.amount) : "No EMI Due"}
            </h2>
            <div className="flex items-center justify-between mt-1 gap-2">
              <p className="text-xs text-muted-foreground">
                {nextEmi?.due_date ? `Due on ${nextEmi.due_date}` : "No scheduled upcoming installment"}
              </p>
              {nextEmi?.amount && (
                <Link href={checkoutHref} className="text-xs font-semibold text-primary hover:underline">
                  Pay Now
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              {creditScore ? "Credit Score Snapshot" : "Application Status"}
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            {creditScore ? (
              <>
                <h2 className="text-3xl font-bold tabular-nums">{creditScore}</h2>
                <p className="text-xs text-emerald-600 font-medium mt-1">
                  Band: {creditBand || "Verified"}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold">
                  {activeLoan?.status ? activeLoan.status.replace(/_/g, " ") : "Ready to Apply"}
                </h2>
                <Link
                  href={
                    activeLoan?.id
                      ? `/user/apply/status?loan_id=${encodeURIComponent(activeLoan.id)}`
                      : "/user/apply"
                  }
                  className="text-xs font-semibold text-primary hover:underline mt-1 inline-block"
                >
                  {activeLoan?.id ? "Track status →" : "Start application →"}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Handle Profile, KYC & Disbursal Account directly from Dashboard */}
      <QuickProfileCard user={user} bankAccounts={bankAccounts} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-card border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">Your Loans</h3>
            <Link href="/user/loans" className="text-sm font-semibold text-primary hover:underline">
              View All
            </Link>
          </div>

          {loans.length === 0 ? (
            <div className="p-8 rounded-xl bg-muted/30 border border-border/60 text-center space-y-3">
              <Wallet className="w-8 h-8 text-muted-foreground mx-auto" />
              <p className="font-semibold">No loans yet</p>
              <p className="text-xs text-muted-foreground">
                Start a 100% digital application in under 3 minutes.
              </p>
              <Link
                href="/user/apply"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Apply Now
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {loans.slice(0, 4).map((loan) => {
                const statusLabel = (loan.status || "PENDING").replace(/_/g, " ");
                const isActive = ["DISBURSED", "ACTIVE", "OVERDUE"].includes(
                  (loan.status || "").toUpperCase()
                );
                return (
                  <div
                    key={loan.id}
                    className="p-4 rounded-xl bg-muted/30 border border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">{loan.title || "Personal Loan"}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 font-medium">
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        ID: {loan.id.slice(0, 8).toUpperCase()} • {loan.tenure_months} months @ {loan.interest_rate}% p.a.
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-right">
                        <p className="font-bold text-sm tabular-nums">
                          {formatINR(loan.approved_amount || loan.loan_amount)}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          EMI: {formatINR(loan.emi_amount)}/mo
                        </p>
                      </div>
                      <Link
                        href={
                          isActive
                            ? `/user/checkout?loan_id=${encodeURIComponent(
                                loan.id
                              )}&amount=${encodeURIComponent(String(loan.emi_amount))}&type=emi`
                            : `/user/apply/status?loan_id=${encodeURIComponent(loan.id)}`
                        }
                        className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-muted transition"
                      >
                        {isActive ? "Pay EMI" : "Track"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-card border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">Recent Alerts</h3>
            <Link href="/user/notifications" className="text-xs font-semibold text-primary hover:underline">
              See All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent alerts or reminders.</p>
          ) : (
            <div className="space-y-4">
              {notifications.slice(0, 4).map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {item.is_read ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Clock className="w-5 h-5 text-blue-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2">{item.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
