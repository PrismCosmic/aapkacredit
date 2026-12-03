"use client";

import { useState } from "react";
import Link from "next/link";
import {
  User,
  ShieldCheck,
  Building2,
  Pencil,
  Check,
  Loader2,
  ArrowUpRight,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { CustomerUser } from "@/lib/customerApi";
import { getDeviceHeaders } from "@/lib/device";
import { logClientAudit } from "@/lib/auditLogger";

interface QuickProfileCardProps {
  user: CustomerUser | null;
  bankAccounts?: Array<{
    account_number?: string;
    ifsc_code?: string;
    bank_name?: string;
  }>;
}

function maskSuffix(val?: string | null) {
  if (!val) return "Pending";
  if (val.length <= 4) return val;
  return `•••• ${val.slice(-4)}`;
}

export function QuickProfileCard({
  user,
  bankAccounts = [],
}: QuickProfileCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [address, setAddress] = useState(user?.current_address || "");

  const primaryBank = bankAccounts[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, string> = {};
      if (fullName.trim()) payload.full_name = fullName.trim();
      if (email.trim()) payload.email = email.trim();
      if (address.trim()) payload.current_address = address.trim();

      const res = await fetch("/api/portal/users/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getDeviceHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        toast.error(json?.message || "Failed to update profile");
      } else {
        toast.success("Profile updated");
        logClientAudit({
          action: "PROFILE_UPDATED_FROM_DASHBOARD",
          module: "USER_DASHBOARD",
          details: "Borrower updated personal profile from dashboard",
        });
        setEditing(false);
      }
    } catch {
      toast.error("Network error while updating profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-card border border-border p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold leading-tight">
              Profile, KYC & Disbursal Account
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {user?.mobile_number ? `+91 ${user.mobile_number}` : "Verified Borrower"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-muted transition"
          >
            {editing ? (
              <>
                <X className="w-3.5 h-3.5" />
                Cancel
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                Quick Edit
              </>
            )}
          </button>
          <Link
            href="/user/profile"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 hover:bg-blue-600/20 text-xs font-semibold transition"
          >
            Full Profile & Security
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name as per PAN"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground uppercase">
              Current Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House/Flat No, Street, City, PIN"
              className="mt-1 w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              Save Profile
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1">
            <span className="text-muted-foreground">Borrower Details</span>
            <p className="font-semibold text-sm text-foreground truncate">
              {fullName || "Name not updated"}
            </p>
            <p className="text-muted-foreground truncate">
              {email || "Add email address"}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1">
            <span className="text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              KYC Identity
            </span>
            <p className="font-mono font-semibold text-foreground">
              PAN: {maskSuffix(user?.pan_number)}
            </p>
            <p className="font-mono text-muted-foreground">
              Aadhaar: {maskSuffix(user?.aadhar_number)}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1">
            <span className="text-muted-foreground flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              Linked Bank
            </span>
            {primaryBank ? (
              <>
                <p className="font-semibold text-foreground truncate">
                  {primaryBank.bank_name || "Verified Bank"}
                </p>
                <p className="font-mono text-muted-foreground">
                  A/C {maskSuffix(primaryBank.account_number)}
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-foreground">Not linked yet</p>
                <p className="text-muted-foreground">Added during loan application</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
