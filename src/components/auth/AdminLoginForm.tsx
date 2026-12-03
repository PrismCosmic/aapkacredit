"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Lock, User, Eye, EyeOff, ArrowLeft, ShieldCheck } from "lucide-react";
import { loginAction } from "@/app/actions/auth";
import whitelogo from "@/assets/whitelogo.svg";

const initialState = {
  error: "",
};

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-background p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="bg-card rounded-2xl p-7 shadow-xs border border-border">
          <div className="flex flex-col items-center mb-6">
            <Image
              src={whitelogo}
              alt="Aapka Credit"
              className="h-10 w-auto mb-3 dark:invert-0 invert"
              priority
            />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-600/10 text-blue-600 mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Operations Console
            </span>
            <h1 className="text-xl font-semibold text-foreground tracking-tight">
              Admin Dashboard Login
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5 text-center">
              Sign in with your administrator or sub-admin credentials
            </p>
          </div>

          <form action={formAction} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-medium text-muted-foreground mb-1"
              >
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-4 w-4 text-muted-foreground" />
                </div>
                <input
                  id="admin-username"
                  type="text"
                  name="username"
                  required
                  autoComplete="username"
                  className="block w-full h-11 pl-9 pr-3 border border-border rounded-xl bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all text-sm"
                  placeholder="admin"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-muted-foreground mb-1"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                </div>
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  autoComplete="current-password"
                  className="block w-full h-11 pl-9 pr-10 border border-border rounded-xl bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all text-sm"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {state?.error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-xl p-3 text-center font-medium">
                {state.error}
              </div>
            )}

            <div className="pt-1">
              <button
                type="submit"
                disabled={isPending}
                className="w-full h-11 flex items-center justify-center rounded-xl shadow-xs text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 focus:ring-offset-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending ? "Signing in..." : "Sign in to Admin Dashboard"}
              </button>
            </div>
          </form>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to AapkaCredit Website
          </Link>
        </div>
      </div>
    </div>
  );
}
