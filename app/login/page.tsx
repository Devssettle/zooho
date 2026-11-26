"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Mail, Lock, Eye, EyeOff, ShieldCheck, Clock, CircleAlert } from "lucide-react";

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionReason, setSessionReason] = useState<{ type: string; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const reason = new URLSearchParams(window.location.search).get("reason");
      if (reason === "inactivity") {
        setSessionReason({
          type: "inactivity",
          text: "You were automatically logged out due to inactivity (no interaction or user movement detected).",
        });
      } else if (reason === "timeline_expired") {
        setSessionReason({
          type: "timeline_expired",
          text: "Your 8-hour maximum session timeline has expired. Please sign in to resume your financial workspace.",
        });
      } else if (reason === "db_offline") {
        setSessionReason({
          type: "db_offline",
          text: "Database connection is disabled or offline. You have been logged out to protect system integrity.",
        });
      }
    }
  }, []);

  useEffect(() => {
    if (user) {
      router.replace("/sales-log");
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.success) {
        setErrorMessage(res.error || "Failed to sign in. Please check your credentials.");
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Unexpected authentication error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas-subtle flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Header / Brand */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-ink text-canvas font-black text-xl shadow-sm mb-4">
          C
        </div>
        <h1 className="text-2xl font-black tracking-tight text-ink uppercase">CoreERP</h1>
        <p className="text-xs text-ink-muted mt-1 font-medium">Operations & Sales Management Console</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-canvas py-8 px-6 sm:px-10 border border-ink-border rounded-2xl shadow-sm">
          <div className="pb-4 border-b border-ink-border mb-6">
            <h2 className="text-sm font-bold text-ink uppercase tracking-wide">
              Sign In to Your Workspace
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Enter authorized credentials to access your personalized role dashboard.
            </p>
          </div>

          {/* Reason Alert Banner */}
          {sessionReason && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start space-x-2">
              <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <span>{sessionReason.text}</span>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start space-x-2">
              <CircleAlert className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium placeholder:text-ink-muted focus:outline-none focus:border-brand transition"
                />
              </div>
            </div>

            <div>
              <div className="mb-1">
                <label className="block text-xs font-bold text-ink">Account Password</label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs pl-9 pr-10 py-2.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono placeholder:text-ink-muted focus:outline-none focus:border-brand transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-ink text-white text-xs font-bold hover:bg-black transition shadow-sm disabled:opacity-50 flex items-center justify-center space-x-2 mt-2"
            >
              <span>{isSubmitting ? "Authenticating..." : "Sign In to Console"}</span>
            </button>
          </form>

          {/* Client Portal Link */}
          <div className="mt-6 pt-5 border-t border-ink-border text-center">
            <p className="text-[11px] text-ink-muted">
              Are you a client / merchant looking for your payout dashboard?
            </p>
            <a
              href="/client-login"
              className="inline-flex items-center space-x-1.5 mt-2 px-3 py-1.5 rounded-lg bg-canvas-subtle border border-ink-border text-xs font-bold text-ink hover:border-brand hover:text-brand transition shadow-xs"
            >
              <span>Merchant Client Portal Login</span>
              <span>→</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
