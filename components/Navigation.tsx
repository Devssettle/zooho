"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Receipt,
  Building2,
  Landmark,
  CreditCard,
  UsersRound,
  Banknote,
  Wallet,
  ArrowDownToLine,
  Layers,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Lock,
} from "lucide-react";

export default function Navigation() {
  const pathname = usePathname();
  const { user, canView } = useAuth();
  const [isAccountsOpen, setIsAccountsOpen] = useState(true);

  const isDashboard = pathname === "/";
  const isSales = pathname === "/sales-log";
  const isAccounts = pathname.startsWith("/main-accounts");
  const isUsers = pathname === "/users";

  const canViewSales = canView("SALES_LOG");
  const canViewAccounts = canView("MAIN_ACCOUNTS");
  const isMasterAdmin = user?.roleSlug === "master-admin";

  const accountSubItems = [
    { name: "Companies", href: "/main-accounts/companies", icon: Building2 },
    { name: "Banks Name", href: "/main-accounts/banks", icon: Landmark },
    { name: "Payment Processor", href: "/main-accounts/payment-processors", icon: CreditCard },
    { name: "Clients Name", href: "/main-accounts/clients", icon: UsersRound },
    { name: "Payouts", href: "/main-accounts/payouts", icon: Banknote },
    { name: "Payment Method", href: "/main-accounts/payment-methods", icon: Wallet },
    { name: "Payout Method", href: "/main-accounts/payout-methods", icon: ArrowDownToLine },
    { name: "Expense Account", href: "/main-accounts/expense-accounts", icon: Layers },
  ];

  return (
    <nav className="space-y-4">
      <div className="space-y-1">
        {/* Dashboard */}
        <Link
          href="/"
          className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold rounded-lg transition group border ${
            isDashboard
              ? "bg-brand text-white border-brand shadow-sm"
              : "text-ink hover:bg-canvas-subtle border-transparent hover:border-ink-border"
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <LayoutDashboard
              className={`w-4 h-4 transition ${
                isDashboard ? "text-white" : "text-ink-muted group-hover:text-brand"
              }`}
            />
            <span>Dashboard</span>
          </div>
          <span
            className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
              isDashboard
                ? "bg-white/20 text-white"
                : "bg-canvas-subtle text-ink-muted border border-ink-border"
            }`}
          >
            OVERVIEW
          </span>
        </Link>

        {/* Sales */}
        <Link
          href="/sales-log"
          className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold rounded-lg transition group border ${
            isSales
              ? "bg-brand text-white border-brand shadow-sm"
              : canViewSales
              ? "text-ink hover:bg-canvas-subtle border-transparent hover:border-ink-border"
              : "text-ink-muted/60 hover:bg-canvas-subtle/50 border-transparent"
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <Receipt
              className={`w-4 h-4 transition ${
                isSales ? "text-white" : "text-ink-muted group-hover:text-brand"
              }`}
            />
            <span>Sales</span>
          </div>
          <div className="flex items-center space-x-1.5">
            {!canViewSales && (
              <span className="flex items-center space-x-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-canvas-subtle text-ink-muted border border-ink-border">
                <Lock className="w-2.5 h-2.5" />
                <span>RESTRICTED</span>
              </span>
            )}
          </div>
        </Link>

        {/* Main Accounts with Submenu */}
        <div className="space-y-1 pt-1">
          <div
            onClick={() => setIsAccountsOpen(!isAccountsOpen)}
            className={`flex items-center justify-between px-3 py-2 text-xs font-bold rounded-lg cursor-pointer transition select-none ${
              isAccounts && !isAccountsOpen
                ? "bg-brand-light text-brand"
                : "text-ink hover:bg-canvas-subtle"
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Building2 className="w-4 h-4 text-ink-muted" />
              <span className="uppercase text-[11px] tracking-wider text-ink-muted font-black">
                Main Accounts
              </span>
            </div>
            {isAccountsOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-ink-muted" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
            )}
          </div>

          {isAccountsOpen && (
            <div className="space-y-0.5 pl-3 border-l-2 border-ink-border ml-3.5 my-1">
              {accountSubItems.map((item) => {
                const isSubActive = pathname === item.href;
                const IconComponent = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-lg transition ${
                      isSubActive
                        ? "bg-brand text-white font-bold shadow-xs"
                        : "text-ink-muted hover:text-ink hover:bg-canvas-subtle"
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <IconComponent
                        className={`w-3.5 h-3.5 ${
                          isSubActive ? "text-white" : "text-ink-muted"
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Users */}
        <div className="pt-2">
          <Link
            href="/users"
            className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold rounded-lg transition group border ${
              isUsers
                ? "bg-brand text-white border-brand shadow-sm"
                : isMasterAdmin
                ? "text-ink hover:bg-canvas-subtle border-transparent hover:border-ink-border"
                : "text-ink-muted/60 hover:bg-canvas-subtle/50 border-transparent"
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <ShieldCheck
                className={`w-4 h-4 transition ${
                  isUsers ? "text-white" : "text-ink-muted group-hover:text-brand"
                }`}
              />
              <span>Users</span>
            </div>
            <span
              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
                isUsers
                  ? "bg-white/20 text-white"
                  : "bg-canvas-subtle text-ink-muted border border-ink-border"
              }`}
            >
              MASTER
            </span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
