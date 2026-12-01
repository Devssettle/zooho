"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_SALES_LOGS, SalesLog } from "@/lib/initialData";
import {
  TrendingUp,
  Activity,
  ChartColumn,
  ChartPie,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  Lock,
} from "lucide-react";

export default function DashboardPage() {
  const { user, canView } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [salesLogs, setSalesLogs] = useState<SalesLog[]>([]);

  const loadDashboardData = () => {
    fetch("/api/sales-log", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setSalesLogs(res.data);
          try {
            localStorage.setItem("erp_sales_logs", JSON.stringify(res.data));
          } catch {}
        }
      })
      .catch((e) => console.error("MySQL dashboard load error:", e));
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("erp_sales_logs");
      if (stored) {
        setSalesLogs(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Dashboard state load error", e);
    }
    setMounted(true);

    loadDashboardData();

    const handleSync = () => loadDashboardData();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  const {
    totalReceived,
    totalSent,
    totalFees,
    netVolume,
    receivedCount,
    sentCount,
    grossTurnover,
  } = useMemo(() => {
    let received = 0;
    let sent = 0;
    let fees = 0;
    let recCount = 0;
    let sCount = 0;

    salesLogs.forEach((item) => {
      const amt = Number(item.amount) || 0;
      const fee = Number(item.additionalFee) || 0;
      if (item.direction === "Received") {
        received += amt;
        recCount += 1;
      } else {
        sent += amt;
        sCount += 1;
      }
      fees += fee;
    });

    return {
      totalReceived: received,
      totalSent: sent,
      totalFees: fees,
      netVolume: received - sent,
      receivedCount: recCount,
      sentCount: sCount,
      grossTurnover: received + sent,
    };
  }, [salesLogs]);

  // Daily timeline
  const timelineData = useMemo(() => {
    const datesMap: Record<
      string,
      { date: string; received: number; sent: number; fees: number; net: number; count: number }
    > = {};

    salesLogs.forEach((item) => {
      const d = item.transactionDate || "2026-10-21";
      if (!datesMap[d]) {
        datesMap[d] = { date: d, received: 0, sent: 0, fees: 0, net: 0, count: 0 };
      }
      const amt = Number(item.amount) || 0;
      const fee = Number(item.additionalFee) || 0;
      if (item.direction === "Received") {
        datesMap[d].received += amt;
      } else {
        datesMap[d].sent += amt;
      }
      datesMap[d].fees += fee;
      datesMap[d].net = datesMap[d].received - datesMap[d].sent;
      datesMap[d].count += 1;
    });

    return Object.values(datesMap).sort((a, b) => a.date.localeCompare(b.date));
  }, [salesLogs]);

  // Top clients by volume
  const topCounterparties = useMemo(() => {
    const clientMap: Record<string, { name: string; amount: number; count: number }> = {};
    let maxAmt = 0;

    salesLogs.forEach((item) => {
      const name = item.clientName || "Unknown Customer";
      const amt = Number(item.amount) || 0;
      if (!clientMap[name]) {
        clientMap[name] = { name, amount: 0, count: 0 };
      }
      clientMap[name].amount += amt;
      clientMap[name].count += 1;
      if (clientMap[name].amount > maxAmt) {
        maxAmt = clientMap[name].amount;
      }
    });

    return Object.values(clientMap)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map((c) => ({
        ...c,
        relativePercent: maxAmt > 0 ? (c.amount / maxAmt) * 100 : 0,
      }));
  }, [salesLogs]);

  // Trajectory running net points
  const trajectoryPoints = useMemo(() => {
    let runningNet = 0;
    return timelineData.map((d) => {
      runningNet += d.net;
      return {
        date: d.date,
        cumulativeNet: runningNet,
        dailyNet: d.net,
      };
    });
  }, [timelineData]);

  const maxNet = useMemo(() => {
    if (trajectoryPoints.length === 0) return 100000;
    const maxVal = Math.max(...trajectoryPoints.map((p) => p.cumulativeNet), 10000);
    return maxVal * 1.25;
  }, [trajectoryPoints]);

  if (!mounted) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-2">
        <div className="h-8 w-8 bg-ink text-white font-black flex items-center justify-center rounded-lg text-xs animate-pulse">
          C
        </div>
        <p className="text-xs font-bold text-ink uppercase tracking-wider">
          Loading Financial Graphs...
        </p>
      </div>
    );
  }

  if (user && !canView("DASHBOARD") && !canView("SALES_LOG")) {
    return (
      <div className="bg-canvas border border-ink-border rounded-xl p-10 max-w-lg mx-auto text-center shadow-sm my-12">
        <div className="w-12 h-12 rounded-xl bg-canvas-subtle text-ink-muted flex items-center justify-center mx-auto mb-3 border border-ink-border">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-ink uppercase tracking-wider">Dashboard Restricted</h3>
        <p className="text-xs text-ink-muted mt-1">
          Your account role does not have authorization to view aggregate financial dashboards.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink-border">
        <div>
          <h1 className="text-xl font-black text-ink uppercase tracking-tight">Executive Dashboard</h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Operational liquidity, counterparty transaction volumes & settlement trajectory.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Link
            href="/sales-log"
            className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
          >
            <span>Open Sales Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Received */}
        <div className="bg-canvas border border-ink-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
              Total Inbound Received
            </span>
            <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-ink">
              ${totalReceived.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center space-x-2 mt-1 text-[11px] text-ink-muted">
              <span className="font-bold text-emerald-600">{receivedCount} settlements</span>
              <span>•</span>
              <span>Gross capture</span>
            </div>
          </div>
        </div>

        {/* Total Outbound Sent */}
        <div className="bg-canvas border border-ink-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
              Total Outbound Payouts
            </span>
            <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-ink">
              ${totalSent.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center space-x-2 mt-1 text-[11px] text-ink-muted">
              <span className="font-bold text-blue-600">{sentCount} disbursements</span>
              <span>•</span>
              <span>Client payouts</span>
            </div>
          </div>
        </div>

        {/* Net Settlement Balance */}
        <div className="bg-canvas border border-ink-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
              Net Settlement Volume
            </span>
            <div className="h-7 w-7 rounded-lg bg-brand-light text-brand flex items-center justify-center border border-brand/20">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-brand">
              ${netVolume.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center space-x-2 mt-1 text-[11px] text-ink-muted">
              <span className="font-bold text-brand">Inbound minus Payouts</span>
            </div>
          </div>
        </div>

        {/* Total Merchant Fees */}
        <div className="bg-canvas border border-ink-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
              Platform & Gateway Fees
            </span>
            <div className="h-7 w-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
              <ChartColumn className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-ink">
              ${totalFees.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center space-x-2 mt-1 text-[11px] text-ink-muted">
              <span className="font-bold text-purple-600">Merchant deductions</span>
            </div>
          </div>
        </div>
      </div>

      {/* Trajectory & Counterparties Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SVG Cumulative Trajectory Curve */}
        <div className="lg:col-span-7 bg-canvas border border-ink-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-ink-border mb-4">
            <div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-brand" />
                <h3 className="text-xs font-bold text-ink uppercase tracking-wider">
                  Cumulative Net Settlement Trajectory
                </h3>
              </div>
              <p className="text-[11px] text-ink-muted mt-0.5">
                Running cumulative balance curve over captured payment settlement dates.
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-brand-light text-brand border border-brand/20">
              Net Balance: ${netVolume.toLocaleString("en-US", { maximumFractionDigits: 0 })}
            </span>
          </div>

          <div className="relative pt-2">
            <svg viewBox="0 0 600 200" className="w-full h-56 overflow-visible" preserveAspectRatio="none">
              <defs>
                <linearGradient id="netTrajectoryGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Gridlines */}
              {[0, 0.33, 0.66, 1].map((ratio) => {
                const y = 170 - 140 * ratio;
                return (
                  <line
                    key={ratio}
                    x1="45"
                    y1={y}
                    x2="590"
                    y2={y}
                    stroke="#E4E4E7"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                );
              })}

              {trajectoryPoints.length > 0 && (() => {
                const points = trajectoryPoints.map((pt, i) => ({
                  x: 60 + (i / Math.max(trajectoryPoints.length - 1, 1)) * 520,
                  y: 170 - (pt.cumulativeNet / maxNet) * 140,
                  pt,
                }));

                const pathD = points.reduce(
                  (acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`,
                  ""
                );
                const areaD = `${pathD} L ${points[points.length - 1].x} 170 L ${points[0].x} 170 Z`;

                return (
                  <>
                    <path d={areaD} fill="url(#netTrajectoryGradient)" />
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#1D4ED8"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {points.map((p, idx) => (
                      <g key={idx}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="5"
                          fill="#FFFFFF"
                          stroke="#1D4ED8"
                          strokeWidth="3"
                          className="hover:r-7 transition-all cursor-pointer"
                        />
                        <text
                          x={p.x}
                          y={p.y - 12}
                          textAnchor="middle"
                          className="text-[10px] font-mono font-bold fill-brand"
                        >
                          ${(p.pt.cumulativeNet / 1000).toFixed(1)}k
                        </text>
                        <text
                          x={p.x}
                          y="188"
                          textAnchor="middle"
                          className="text-[10px] font-mono fill-slate-500"
                        >
                          {p.pt.date.slice(5)}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Top Counterparties by Volume */}
        <div className="lg:col-span-5 bg-canvas border border-ink-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 pb-4 border-b border-ink-border mb-4">
              <Activity className="w-4 h-4 text-brand" />
              <div>
                <h3 className="text-xs font-bold text-ink uppercase tracking-wider">
                  Top Counterparties by Volume
                </h3>
                <p className="text-[10px] text-ink-muted">Highest volume settlement clients</p>
              </div>
            </div>

            <div className="space-y-4">
              {topCounterparties.map((c, idx) => (
                <div key={c.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ink truncate max-w-[200px]">
                      {idx + 1}. {c.name}
                    </span>
                    <span className="font-mono font-bold text-ink tabular-nums">
                      ${c.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="w-full bg-canvas-subtle rounded-full h-2.5 overflow-hidden border border-ink-border">
                    <div
                      className="bg-brand h-full rounded-full transition-all duration-500"
                      style={{ width: `${c.relativePercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-ink-border flex items-center justify-between text-xs">
            <span className="text-ink-muted">
              Gross Turn: <strong className="text-ink">${grossTurnover.toLocaleString("en-US")}</strong>
            </span>
            <Link
              href="/sales-log"
              className="text-xs font-bold text-brand hover:underline flex items-center space-x-1"
            >
              <span>View Sales</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
