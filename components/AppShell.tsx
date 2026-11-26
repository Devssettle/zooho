"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth, formatTimeRemaining } from "@/context/AuthContext";
import Navigation from "./Navigation";
import {
  Database,
  LogOut,
  Clock,
  CircleAlert,
} from "lucide-react";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    logout,
    isLoading,
    timelineRemainingMs,
    inactivityRemainingMs,
    isIdleWarningVisible,
    resetInactivityTimer,
  } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [dbStatus, setDbStatus] = useState<"connected" | "connecting" | "error">("connecting");

  useEffect(() => {
    setMounted(true);

    // Warm up and sync data directly from Hostinger MySQL
    fetch("/api/data")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setDbStatus("connected");
          if (json.data.salesLogs) localStorage.setItem("erp_sales_logs", JSON.stringify(json.data.salesLogs));
          if (json.data.clients) localStorage.setItem("erp_master_clients", JSON.stringify(json.data.clients));
          if (json.data.companies) localStorage.setItem("erp_master_companies", JSON.stringify(json.data.companies));
          if (json.data.banks) localStorage.setItem("erp_master_banks", JSON.stringify(json.data.banks));
          if (json.data.paymentProcessors) localStorage.setItem("erp_master_processors", JSON.stringify(json.data.paymentProcessors));
          if (json.data.paymentMethods) localStorage.setItem("erp_master_payment_methods", JSON.stringify(json.data.paymentMethods));
          if (json.data.payoutMethods) localStorage.setItem("erp_master_payout_methods", JSON.stringify(json.data.payoutMethods));
          if (json.data.expenseAccounts) localStorage.setItem("erp_master_expense_accounts", JSON.stringify(json.data.expenseAccounts));
          if (json.data.paidPayoutIds) localStorage.setItem("erp_paid_payout_ids", JSON.stringify(json.data.paidPayoutIds));
          // Notify any loaded page to re-render with fresh MySQL data
          window.dispatchEvent(new Event("erp_mysql_synced"));
        } else {
          setDbStatus("error");
        }
      })
      .catch((err) => {
        console.error("MySQL connection error:", err);
        setDbStatus("error");
      });
  }, []);

  const isLoginPage = pathname === "/login";
  const isClientPortal = pathname.startsWith("/portal") || pathname === "/client-login";

  useEffect(() => {
    if (!mounted || isLoading || user || isLoginPage || isClientPortal) return;
    if (typeof document !== "undefined") {
      document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    }
    window.location.href = "/login";
  }, [mounted, user, isLoading, isLoginPage, isClientPortal]);

  if (isLoginPage || isClientPortal) {
    return <main className="min-h-screen bg-canvas-subtle">{children}</main>;
  }

  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen bg-canvas-subtle flex flex-col items-center justify-center p-6 text-center">
        <div className="h-10 w-10 bg-ink text-canvas font-black flex items-center justify-center rounded-xl text-lg animate-pulse mb-3">
          C
        </div>
        <p className="text-xs font-bold text-ink uppercase tracking-wider">
          Connecting to MySQL & Verifying Session...
        </p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-canvas-subtle">
      {/* Sidebar */}
      <aside className="w-64 bg-canvas border-r border-ink-border flex flex-col justify-between p-4 shrink-0 h-screen sticky top-0 z-30 overflow-y-auto">
        <div className="space-y-6">
          {/* Logo / Brand */}
          <Link
            href="/"
            className="flex items-center space-x-3 px-3 py-3 border-b border-ink-border pb-4 hover:opacity-90 transition block"
          >
            <div className="h-9 w-9 rounded-xl bg-ink text-canvas font-black flex items-center justify-center text-sm shadow-sm shrink-0">
              C
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-sm font-black text-ink tracking-tight uppercase">CoreERP</span>
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-brand-light text-brand border border-brand/20">
                  PRO
                </span>
              </div>
              <p className="text-[10px] text-ink-muted font-medium truncate max-w-[150px]">
                Operations & Sales Console
              </p>
            </div>
          </Link>

          {/* Navigation */}
          <Navigation />
        </div>

        {/* Bottom Session Info & Operator Badge */}
        <div className="space-y-3 pt-4 border-t border-ink-border">
          {/* Operator Info */}
          <div className="flex items-center space-x-3 px-2 py-1.5 rounded-lg bg-canvas-subtle border border-ink-border">
            <div className="h-8 w-8 rounded-lg bg-ink text-canvas font-bold text-xs flex items-center justify-center shrink-0">
              {user.avatar || "HK"}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-ink truncate">{user.name}</p>
              <p className="text-[10px] text-ink-muted truncate font-medium">{user.role}</p>
            </div>
          </div>

          {/* Session Countdown */}
          <div className="px-2.5 py-2 rounded-lg bg-canvas-subtle border border-ink-border space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ink-muted flex items-center space-x-1">
                <Clock className="w-3 h-3 text-ink-muted" />
                <span>Session Expiry:</span>
              </span>
              <span className="font-mono font-bold text-ink">
                {formatTimeRemaining(timelineRemainingMs)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ink-muted">Inactivity Timer:</span>
              <span className="font-mono font-bold text-brand">
                {formatTimeRemaining(inactivityRemainingMs)}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        {/* Top Header */}
        <header className="h-14 bg-canvas border-b border-ink-border px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-ink uppercase tracking-wide">
              {pathname === "/"
                ? "Executive Dashboard"
                : pathname.startsWith("/sales-log")
                ? "Sales & Financial Ledger"
                : pathname.startsWith("/main-accounts")
                ? "Main Accounts"
                : pathname.startsWith("/users")
                ? "User Management"
                : "Console"}
            </span>
          </div>

          {/* Action Tools */}
          <div className="flex items-center space-x-3">
            {/* Live MySQL Database Indicator */}
            <div
              className={`hidden sm:inline-flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                dbStatus === "connected"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : dbStatus === "connecting"
                  ? "bg-blue-50 text-blue-800 border-blue-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>MySQL Live</span>
            </div>

            {/* Logout */}
            <button
              onClick={() => logout()}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-ink text-white hover:bg-black transition shadow-sm ml-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 flex-1">{children}</main>
      </div>

      {/* Inactivity Warning Dialog */}
      {isIdleWarningVisible && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
              <CircleAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Inactivity Warning</h3>
              <p className="text-xs text-ink-muted mt-1">
                You have been inactive. For financial security, your session will automatically terminate in{" "}
                <span className="font-mono font-bold text-amber-600">
                  {formatTimeRemaining(inactivityRemainingMs)}
                </span>
                .
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center space-x-3">
              <button
                onClick={() => logout("inactivity")}
                className="text-xs font-bold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
              >
                Log Out Now
              </button>
              <button
                onClick={resetInactivityTimer}
                className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
              >
                Continue Working
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
