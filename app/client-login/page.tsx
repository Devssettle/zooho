"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useClientAuth } from "@/context/ClientAuthContext";
import {
  Building2,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CircleAlert,
  ArrowRight,
} from "lucide-react";

export default function ClientLoginPage() {
  const { clientUser, clientLogin, isLoading } = useClientAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated as client, redirect to portal
  useEffect(() => {
    if (typeof window !== "undefined") {
      const reason = new URLSearchParams(window.location.search).get("reason");
      if (reason === "db_offline") {
        setErrorMessage("Database connection is disabled or offline. You have been logged out to protect system integrity.");
        return;
      }
    }
    if (!isLoading && clientUser) {
      router.replace("/portal");
    }
  }, [clientUser, isLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await clientLogin(identifier, password);
      if (res.success) {
        router.push("/portal");
      } else {
        setErrorMessage(res.error || "Login failed. Please check your credentials.");
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Unexpected authentication error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Top Banner / Logo */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-blue-600 text-white font-black text-2xl shadow-lg shadow-blue-500/20 mb-3">
          <Building2 className="w-7 h-7 text-white" />
        </div>
        <div className="flex items-center justify-center space-x-2">
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            MERCHANT PORTAL
          </h1>
          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
            Client Access
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Live Payout Settlements, Inbound Sales & Double-Entry Ledgers
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 border border-slate-200 rounded-2xl shadow-sm">
          <div className="pb-4 border-b border-slate-100 mb-6">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Sign In to Your Merchant Dashboard
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your Client Email or Merchant Code (e.g. CLI-907) to review your real-time financials.
            </p>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start space-x-2">
              <CircleAlert className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Client Email or Client Code
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. ajax@lve.com or CLI-907"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Account Password</label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs pl-9 pr-10 py-2.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition shadow-sm disabled:opacity-50 flex items-center justify-center space-x-2 mt-4 cursor-pointer"
            >
              <span>{isSubmitting ? "Verifying Merchant Credentials..." : "Access Merchant Dashboard"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Internal Staff Link */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-500">
              Internal operator or finance officer?
            </p>
            <Link
              href="/login"
              className="inline-flex items-center space-x-1 text-xs font-bold text-slate-700 hover:text-blue-600 transition mt-1"
            >
              <span>Go to Staff Operations Console</span>
              <span>→</span>
            </Link>
          </div>
        </div>

        {/* Security & SSL Badge */}
        <div className="mt-6 flex items-center justify-center space-x-2 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>256-Bit SSL Encrypted Client Portal Session</span>
        </div>
      </div>
    </div>
  );
}
