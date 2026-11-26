"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useClientAuth } from "@/context/ClientAuthContext";
import {
  Building2,
  LogOut,
  Calendar,
  Download,
  Printer,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  TrendingUp,
  Percent,
  Banknote,
  RotateCcw,
  FileSpreadsheet,
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  ShieldAlert,
  HelpCircle,
  RefreshCw,
  Wallet,
  Receipt,
  CreditCard,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Info,
} from "lucide-react";
import { calculateCommissionAndPayout } from "@/lib/foundapay";
import { Client, SalesLog, INITIAL_SALES_LOGS } from "@/lib/initialData";

export default function ClientPortalDashboard() {
  const { clientUser, isLoading, clientLogout, refreshClientProfile } = useClientAuth();
  const router = useRouter();

  const [salesLogs, setSalesLogs] = useState<SalesLog[]>(INITIAL_SALES_LOGS);
  const [paidTxnIds, setPaidTxnIds] = useState<string[]>([]);
  const [payoutRecords, setPayoutRecords] = useState<any[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);

  // Active view tab
  const [activeTab, setActiveTab] = useState<"ledger" | "sales" | "disbursements" | "agreement">("ledger");

  // Ledger state
  const [selectedMonth, setSelectedMonth] = useState<string>("");

  // Filters for sales
  const [salesSearch, setSalesSearch] = useState("");
  const [salesStatusFilter, setSalesStatusFilter] = useState("ALL");

  // Expandable transaction breakdown states
  const [expandedSalesTxnIds, setExpandedSalesTxnIds] = useState<string[]>([]);
  const [expandedLedgerIds, setExpandedLedgerIds] = useState<string[]>([]);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const toggleExpandSalesTxn = (id: string) => {
    setExpandedSalesTxnIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleExpandLedger = (id: string) => {
    setExpandedLedgerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !clientUser) {
      router.replace("/client-login");
    }
  }, [clientUser, isLoading, router]);

  // Master helper: merge stored or fetched logs with master initial seed data so records are never missing
  const mergeWithInitialLogs = (existingLogs: any[]): SalesLog[] => {
    const map = new Map<string, SalesLog>();
    INITIAL_SALES_LOGS.forEach((log) => map.set(log.id, log));
    if (Array.isArray(existingLogs)) {
      existingLogs.forEach((log) => {
        if (log && log.id) {
          map.set(log.id, { ...map.get(log.id), ...log });
        }
      });
    }
    return Array.from(map.values());
  };

  // Load latest data from localStorage and attempt MySQL sync
  const loadPortalData = async () => {
    setIsDataLoading(true);
    // 1. Immediately populate from local CRM store merged with initial logs so data displays with zero lag
    try {
      const storedLogs = localStorage.getItem("erp_sales_logs");
      if (storedLogs) {
        setSalesLogs(mergeWithInitialLogs(JSON.parse(storedLogs)));
      } else {
        setSalesLogs(INITIAL_SALES_LOGS);
      }
      const storedPaid = localStorage.getItem("erp_paid_payout_ids");
      if (storedPaid) setPaidTxnIds(JSON.parse(storedPaid));
      const storedRecords = localStorage.getItem("erp_payout_records");
      if (storedRecords) setPayoutRecords(JSON.parse(storedRecords));
    } catch (e) {
      console.warn("Failed to read portal data from localStorage:", e);
      setSalesLogs(INITIAL_SALES_LOGS);
    }

    // 2. Attempt fetching updated records from API with a 3s timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await fetch("/api/data", { signal: controller.signal });
      clearTimeout(timeoutId);

      const json = await res.json();
      if (json.success && json.data) {
        if (json.data.salesLogs && Array.isArray(json.data.salesLogs)) {
          setSalesLogs(mergeWithInitialLogs(json.data.salesLogs));
        }
        if (json.data.paidPayoutIds) setPaidTxnIds(json.data.paidPayoutIds);
        if (json.data.payoutRecords) setPayoutRecords(json.data.payoutRecords);
      }
    } catch (err) {
      console.warn("API sync offline or timed out, relying on local master records:", err);
    } finally {
      setIsDataLoading(false);
    }
  };

  useEffect(() => {
    try {
      const storedLogs = localStorage.getItem("erp_sales_logs");
      if (storedLogs) {
        setSalesLogs(mergeWithInitialLogs(JSON.parse(storedLogs)));
      } else {
        setSalesLogs(INITIAL_SALES_LOGS);
      }
      const storedPaid = localStorage.getItem("erp_paid_payout_ids");
      if (storedPaid) setPaidTxnIds(JSON.parse(storedPaid));
      const storedRecords = localStorage.getItem("erp_payout_records");
      if (storedRecords) setPayoutRecords(JSON.parse(storedRecords));
    } catch (e) {
      console.warn(e);
      setSalesLogs(INITIAL_SALES_LOGS);
    }
  }, []);

  useEffect(() => {
    if (clientUser) {
      loadPortalData();
    }
  }, [clientUser]);

  // Filter only transactions belonging to this client (flexible multi-field matching)
  const clientTxns = useMemo(() => {
    if (!clientUser) return [];
    const uId = (clientUser.id || "").toLowerCase().trim();
    const uCode = (clientUser.clientCode || "").toLowerCase().trim();
    const uName = (clientUser.name || "").toLowerCase().trim();

    return salesLogs.filter((txn) => {
      const tClientId = (txn.clientId || "").toLowerCase().trim();
      const tClientCode = ((txn as any).clientCode || "").toLowerCase().trim();
      const tClientName = (txn.clientName || "").toLowerCase().trim();

      const idMatch =
        (uId && (tClientId === uId || tClientCode === uId)) ||
        (uCode && (tClientId === uCode || tClientCode === uCode));

      const nameMatch =
        uName &&
        tClientName &&
        (tClientName === uName ||
          tClientName.includes(uName) ||
          uName.includes(tClientName));

      return Boolean(idMatch || nameMatch);
    });
  }, [salesLogs, clientUser]);

  // Custom payouts for this client (flexible multi-field matching)
  const clientCustomPayouts = useMemo(() => {
    if (!clientUser) return [];
    const uId = (clientUser.id || "").toLowerCase().trim();
    const uCode = (clientUser.clientCode || "").toLowerCase().trim();
    const uName = (clientUser.name || "").toLowerCase().trim();

    return payoutRecords.filter((p) => {
      const pId = (p.clientId || "").toLowerCase().trim();
      const pCode = ((p as any).clientCode || "").toLowerCase().trim();
      const pName = (p.clientName || "").toLowerCase().trim();

      const idMatch =
        (uId && (pId === uId || pCode === uId)) ||
        (uCode && (pId === uCode || pCode === uCode));

      const nameMatch =
        uName &&
        pName &&
        (pName === uName || pName.includes(uName) || uName.includes(pName));

      return Boolean(idMatch || nameMatch);
    });
  }, [payoutRecords, clientUser]);

  // Available months
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const currentMonth = new Date().toISOString().slice(0, 7);
    monthSet.add(currentMonth);

    if (clientUser?.createdAt) {
      monthSet.add(clientUser.createdAt.slice(0, 7));
    }

    clientTxns.forEach((txn) => {
      if (txn.transactionDate && (txn.direction === "Sent" || txn.depositedStatus === "Deposited")) {
        monthSet.add(txn.transactionDate.slice(0, 7));
      }
    });

    clientCustomPayouts.forEach((cp) => {
      const d = cp.paidAt || cp.createdAt;
      if (d) monthSet.add(d.slice(0, 7));
    });

    return Array.from(monthSet).sort().reverse();
  }, [clientTxns, clientCustomPayouts, clientUser]);

  useEffect(() => {
    if (!selectedMonth && availableMonths.length > 0) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [availableMonths, selectedMonth]);

  // Calculate live balances & metrics for this client
  const metrics = useMemo(() => {
    if (!clientUser) {
      return {
        totalReceived: 0,
        pendingPayouts: 0,
        unreleasedPayouts: 0,
        previousBalance: 0,
        effectivePrevBal: 0,
        customPayoutsDisbursed: 0,
        totalOutboundDisbursed: 0,
        totalPayoutBalance: 0,
        totalReserves: 0,
        ourProfit: 0,
        totalThirdPartyCommission: 0,
        totalRefundDebits: 0,
        totalProcessorFees: 0,
        totalClearedDisbursements: 0,
      };
    }

    let totalReceived = 0;
    let pendingPayouts = 0;
    let unreleasedPayouts = 0;
    let totalReserves = 0;
    let ourProfit = 0;
    let totalThirdPartyCommission = 0;
    let totalRefundDebits = 0;
    let totalProcessorFees = 0;

    clientTxns.forEach((txn) => {
      if (txn.direction === "Sent") return;

      const gross = Number(txn.amount) || 0;
      const fee = Number(txn.additionalFee) || 0;
      totalReceived += gross;
      totalProcessorFees += fee;

      const comm = calculateCommissionAndPayout(txn, clientUser);
      const isPaid = paidTxnIds.includes(txn.id);

      if (txn.status === "Refunded" || txn.status === "Chargeback") {
        const notifFee = txn.status === "Chargeback" ? 90 : 40;
        const clawback = isPaid ? notifFee : comm.refundCalculation.totalClientDeduction;
        totalRefundDebits += clawback;
      } else {
        if (txn.depositedStatus === "Deposited") {
          if (txn.releaseStatus === "Released") {
            if (!isPaid) {
              pendingPayouts += comm.clientPayout;
              totalReserves += comm.reserveAmount;
              ourProfit += comm.ourCommissionAmount;
              totalThirdPartyCommission += comm.thirdPartyCommissionAmount;
            }
          } else {
            unreleasedPayouts += comm.clientPayout;
          }
        }
      }
    });

    // Custom disbursements for this client that are paid
    const customPayoutsDisbursed = clientCustomPayouts
      .filter((p) => p.isPaid)
      .reduce((sum, p) => sum + (Number(p.clientPayout) || 0), 0);

    // Outbound disbursements for this client
    const totalOutboundDisbursed = clientTxns
      .filter((txn) => txn.direction === "Sent" && txn.status !== "Refunded")
      .reduce((sum, txn) => sum + (Number(txn.amount) || 0), 0);

    const prevBalId = `PREV-BAL-${clientUser.id}`;
    const isPrevPaid = paidTxnIds.includes(prevBalId);
    const rawPrevBal = Number(clientUser.previousBalance) || 0;
    const effectivePrevBal = isPrevPaid ? 0 : rawPrevBal;

    const totalPayoutBalance = Math.max(
      0,
      pendingPayouts + effectivePrevBal - totalRefundDebits - customPayoutsDisbursed - totalOutboundDisbursed
    );

    // Total cleared disbursements
    let clearedPaidTxnsAmt = 0;
    clientTxns.forEach((txn) => {
      if (txn.direction !== "Sent" && paidTxnIds.includes(txn.id) && txn.status !== "Refunded" && txn.status !== "Chargeback") {
        const comm = calculateCommissionAndPayout(txn, clientUser);
        clearedPaidTxnsAmt += comm.clientPayout;
      }
    });

    const totalClearedDisbursements = clearedPaidTxnsAmt + customPayoutsDisbursed + totalOutboundDisbursed + (isPrevPaid ? rawPrevBal : 0);

    return {
      totalReceived,
      pendingPayouts,
      unreleasedPayouts,
      previousBalance: rawPrevBal,
      effectivePrevBal,
      customPayoutsDisbursed,
      totalOutboundDisbursed,
      totalPayoutBalance,
      totalReserves,
      ourProfit,
      totalThirdPartyCommission,
      totalRefundDebits,
      totalProcessorFees,
      totalClearedDisbursements,
    };
  }, [clientTxns, clientUser, paidTxnIds, clientCustomPayouts]);

  // Combined Commission Rate for Client Portal (our commission + third party combined)
  const combinedCommissionRate = useMemo(() => {
    if (!clientUser) return "0%";
    const baseComm = parseFloat(String(clientUser.commissionPercent || "0").replace("%", "")) || 0;
    const thirdComm = clientUser.commissionStructure === "TWO_PARTY"
      ? (parseFloat(String(clientUser.thirdPartyCommissionPercent || "0").replace("%", "")) || 0)
      : 0;
    const total = baseComm + thirdComm;
    return `${Number(total.toFixed(2))}%`;
  }, [clientUser]);

  // Comprehensive Monthly Settlement Ledger Calculation (5 Columns)
  const monthlyLedgerSummary = useMemo(() => {
    if (!clientUser) return { monthlyList: [], itemizedEntriesByMonth: {} };

    const sortedChronologicalMonths = [...availableMonths].sort();
    let rollForwardBalance = Number(clientUser.previousBalance) || 0;

    const monthlyList: Array<{
      month: string;
      monthName: string;
      openingBalance: number;
      txnCount: number;
      grossVolume: number;
      merchantFees: number;
      netReceivable: number;
      ourCommission: number;
      thirdPartyCommission: number;
      reservesHeld: number;
      netPayoutEarned: number;
      refundDebits: number;
      payoutsDisbursed: number;
      closingBalance: number;
    }> = [];

    const itemizedEntriesByMonth: Record<
      string,
      Array<{
        id: string;
        date: string;
        time: string;
        dateTime: string;
        type: "OPENING" | "TXN" | "PAYOUT" | "REFUND" | "CUSTOM_PAYOUT" | "OUTBOUND";
        voucherNumber: string;
        description: string;
        gross: number;
        merchantFee: number;
        commission: number;
        reserve: number;
        debit: number;
        credit: number;
        inflow: number;
        outflow: number;
        runningBalance: number;
        status: string;
        method?: string;
        rawTxn?: any;
      }>
    > = {};

    sortedChronologicalMonths.forEach((month, index) => {
      const monthStartBal = rollForwardBalance;
      const monthTxns = clientTxns.filter((t) => {
        if (!(t.transactionDate || "").startsWith(month)) return false;
        // Inbound txns must be deposited to count into the monthly settlement ledger balance
        if (t.direction !== "Sent" && t.depositedStatus !== "Deposited") return false;
        // Only RELEASED transactions post to client ledger
        if (t.direction !== "Sent" && t.releaseStatus !== "Released") return false;
        return true;
      });
      const monthCustoms = clientCustomPayouts.filter((c) =>
        (c.paidAt || c.createdAt || "").startsWith(month)
      );

      let grossVolume = 0;
      let merchantFees = 0;
      let netReceivable = 0;
      let ourCommission = 0;
      let thirdPartyCommission = 0;
      let reservesHeld = 0;
      let netPayoutEarned = 0;
      let refundDebits = 0;
      let payoutsDisbursed = 0;

      const entries: Array<{
        id: string;
        date: string;
        time: string;
        dateTime: string;
        type: "OPENING" | "TXN" | "PAYOUT" | "REFUND" | "CUSTOM_PAYOUT" | "OUTBOUND";
        voucherNumber: string;
        description: string;
        gross: number;
        merchantFee: number;
        commission: number;
        reserve: number;
        debit: number;
        credit: number;
        inflow: number;
        outflow: number;
        runningBalance: number;
        status: string;
        method?: string;
        rawTxn?: any;
      }> = [];

      let currentRunningBal = monthStartBal;
      const openDebit = monthStartBal < 0 ? Math.abs(monthStartBal) : 0;
      const openCredit = monthStartBal > 0 ? monthStartBal : 0;

      entries.push({
        id: `OPENING-${month}`,
        date: `${month}-01`,
        time: "00:00:00",
        dateTime: `${month}-01 00:00:00`,
        type: "OPENING",
        voucherNumber: index === 0 ? "PREV-BAL" : "BAL-FWD",
        description: index === 0 ? "Initial Opening Balance Carried Forward" : "Balance Forwarded from Prior Month",
        gross: 0,
        merchantFee: 0,
        commission: 0,
        reserve: 0,
        debit: openDebit,
        credit: openCredit,
        inflow: openCredit,
        outflow: openDebit,
        runningBalance: currentRunningBal,
        status: "Carried Forward",
      });

      const sortedTxns = [...monthTxns].sort((a, b) => {
        const tA = a.createdAt || `${a.transactionDate} 00:00:00`;
        const tB = b.createdAt || `${b.transactionDate} 00:00:00`;
        return tA.localeCompare(tB);
      });

      sortedTxns.forEach((txn) => {
        const gross = Number(txn.amount) || 0;
        const fee = Number(txn.additionalFee) || 0;

        const rawDt = txn.createdAt || (txn.transactionDate ? `${txn.transactionDate} 12:00:00` : "");
        const cleanDt = rawDt.includes("T") ? rawDt.replace("T", " ").slice(0, 19) : rawDt.slice(0, 19);
        const dtParts = cleanDt.split(" ");
        const entryDate = dtParts[0] || txn.transactionDate || `${month}-01`;
        const entryTime = dtParts[1] || "12:00:00";

        if (txn.direction === "Sent") {
          payoutsDisbursed += gross;
          currentRunningBal = Math.max(0, currentRunningBal - gross);
          entries.push({
            id: `OUT-${txn.id}`,
            date: entryDate,
            time: entryTime,
            dateTime: cleanDt,
            type: "OUTBOUND",
            voucherNumber: txn.voucherNumber || txn.id,
            description: txn.notes ? `Outbound Disbursement: ${txn.notes}` : `Outbound Payment to ${txn.customerName || clientUser.name}`,
            gross: gross,
            merchantFee: fee,
            commission: 0,
            reserve: 0,
            debit: gross,
            credit: 0,
            inflow: 0,
            outflow: gross,
            runningBalance: currentRunningBal,
            status: txn.status || "PAID",
            method: (txn as any)?.payoutMethodName || txn.paymentMethodName || "Direct Wire",
          });
          return;
        }

        const comm = calculateCommissionAndPayout(txn, clientUser);
        const isPaid = paidTxnIds.includes(txn.id);

        grossVolume += gross;
        merchantFees += fee;
        netReceivable += Math.max(0, gross - fee);

        if (txn.status === "Refunded" || txn.status === "Chargeback") {
          const clawback = isPaid ? (txn.status === "Chargeback" ? 90 : 40) : comm.refundCalculation.totalClientDeduction;

          refundDebits += clawback;
          currentRunningBal = Math.max(0, currentRunningBal - clawback);
          entries.push({
            id: `${txn.status === "Chargeback" ? "CB" : "REF"}-${txn.id}`,
            date: entryDate,
            time: entryTime,
            dateTime: cleanDt,
            type: "REFUND",
            voucherNumber: txn.voucherNumber || txn.id,
            description: isPaid
              ? `${txn.status === "Chargeback" ? "Chargeback Alert Fee & Mandatory Surcharge" : "Refund Alert Fee"} Debit ($${clawback.toFixed(2)})`
              : txn.status === "Chargeback"
              ? `Chargeback Debit (${comm.refundCalculation.methodName})`
              : `Refund Policy Debit (${comm.refundCalculation.methodName})`,
            gross: isPaid ? 0 : gross,
            merchantFee: isPaid ? 0 : fee,
            commission: 0,
            reserve: 0,
            debit: clawback,
            credit: 0,
            inflow: 0,
            outflow: clawback,
            runningBalance: currentRunningBal,
            status: txn.status.toUpperCase(),
            rawTxn: txn,
          });
        } else {
          ourCommission += comm.ourCommissionAmount;
          thirdPartyCommission += comm.thirdPartyCommissionAmount;
          reservesHeld += comm.reserveAmount;
          netPayoutEarned += comm.clientPayout;

          currentRunningBal += comm.clientPayout;

          entries.push({
            id: `TXN-${txn.id}`,
            date: entryDate,
            time: entryTime,
            dateTime: cleanDt,
            type: "TXN",
            voucherNumber: txn.voucherNumber || txn.id,
            description: `Payment Settlement (Customer: ${txn.customerName || txn.externalReference || "Direct"})`,
            gross: gross,
            merchantFee: fee,
            commission: comm.totalCommissionAmount,
            reserve: comm.reserveAmount,
            debit: 0,
            credit: comm.clientPayout,
            inflow: comm.clientPayout,
            outflow: 0,
            runningBalance: currentRunningBal,
            status: txn.status,
            method: txn.paymentMethodName || txn.paymentProcessorName,
            rawTxn: txn,
          });

          if (isPaid) {
            payoutsDisbursed += comm.clientPayout;
            currentRunningBal = Math.max(0, currentRunningBal - comm.clientPayout);
            entries.push({
              id: `DISB-${txn.id}`,
              date: entryDate,
              time: entryTime,
              dateTime: cleanDt,
              type: "PAYOUT",
              voucherNumber: `DISB-${txn.voucherNumber || txn.id}`,
              description: `Cleared Payout Disbursement to ${clientUser.name}`,
              gross: 0,
              merchantFee: 0,
              commission: 0,
              reserve: 0,
              debit: comm.clientPayout,
              credit: 0,
              inflow: 0,
              outflow: comm.clientPayout,
              runningBalance: currentRunningBal,
              status: "PAID",
              method: (txn as any)?.payoutMethodName || clientUser.paymentProcessorName || "Direct Payout",
            });
          }
        }
      });

      monthCustoms.forEach((cp) => {
        const cpAmt = Number(cp.clientPayout) || 0;
        if (cp.isPaid) {
          payoutsDisbursed += cpAmt;
          currentRunningBal = Math.max(0, currentRunningBal - cpAmt);
          const cpRaw = cp.paidAt || cp.createdAt || `${month}-15 12:00:00`;
          const cpClean = cpRaw.includes("T") ? cpRaw.replace("T", " ").slice(0, 19) : cpRaw.slice(0, 19);
          const cpParts = cpClean.split(" ");

          entries.push({
            id: cp.salesLogId,
            date: cpParts[0] || `${month}-15`,
            time: cpParts[1] || "12:00:00",
            dateTime: cpClean,
            type: "CUSTOM_PAYOUT",
            voucherNumber: cp.salesLogId,
            description: `Custom Payout Disbursement (${cp.notes || "Lump-sum clearance"})`,
            gross: Number(cp.grossAmount) || 0,
            merchantFee: 0,
            commission: 0,
            reserve: 0,
            debit: cpAmt,
            credit: 0,
            inflow: 0,
            outflow: cpAmt,
            runningBalance: currentRunningBal,
            status: "PAID",
            method: cp.payoutMethod || "Custom Payout",
          });
        }
      });

      const closingBalance = currentRunningBal;
      rollForwardBalance = closingBalance;

      const [yearStr, monthStr] = month.split("-");
      const dObj = new Date(Number(yearStr), Number(monthStr) - 1, 1);
      const monthName = dObj.toLocaleDateString("en-US", { month: "long", year: "numeric" });

      monthlyList.push({
        month,
        monthName,
        openingBalance: monthStartBal,
        txnCount: monthTxns.length,
        grossVolume,
        merchantFees,
        netReceivable,
        ourCommission,
        thirdPartyCommission,
        reservesHeld,
        netPayoutEarned,
        refundDebits,
        payoutsDisbursed,
        closingBalance,
      });

      itemizedEntriesByMonth[month] = entries;
    });

    return { monthlyList, itemizedEntriesByMonth };
  }, [availableMonths, clientTxns, clientCustomPayouts, clientUser, paidTxnIds]);

  // Active month entries & summary
  const activeMonthEntries = useMemo(() => {
    return monthlyLedgerSummary.itemizedEntriesByMonth[selectedMonth] || [];
  }, [monthlyLedgerSummary, selectedMonth]);

  const activeMonthSummary = useMemo(() => {
    return (
      monthlyLedgerSummary.monthlyList.find((m) => m.month === selectedMonth) || {
        openingBalance: 0,
        grossVolume: 0,
        merchantFees: 0,
        netReceivable: 0,
        ourCommission: 0,
        thirdPartyCommission: 0,
        reservesHeld: 0,
        netPayoutEarned: 0,
        refundDebits: 0,
        payoutsDisbursed: 0,
        closingBalance: 0,
      }
    );
  }, [monthlyLedgerSummary, selectedMonth]);

  // Export CSV function for client ledger
  const exportLedgerCsv = () => {
    if (!clientUser || activeMonthEntries.length === 0) return;

    const headers = [
      "Date & Time",
      "Particulars",
      "Debit (-)",
      "Credit (+)",
      "Total / Running Balance",
      "Status",
    ];

    const rows = activeMonthEntries.map((e) => [
      `"${e.dateTime || `${e.date} ${e.time}`}"`,
      `"${(e.voucherNumber ? `${e.voucherNumber} - ` : "") + e.description.replace(/"/g, '""')}"`,
      e.debit > 0 ? e.debit.toFixed(2) : "",
      e.credit > 0 ? e.credit.toFixed(2) : "",
      e.runningBalance.toFixed(2),
      `"${e.status}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute(
      "download",
      `Settlement_Ledger_${selectedMonth}_${clientUser.name.replace(/\s+/g, "_")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered sales list
  const filteredSales = useMemo(() => {
    return clientTxns.filter((txn) => {
      if (txn.direction === "Sent") return false;
      const q = salesSearch.toLowerCase();
      const matchesSearch =
        !q ||
        txn.voucherNumber?.toLowerCase().includes(q) ||
        txn.id.toLowerCase().includes(q) ||
        (txn.customerName || "").toLowerCase().includes(q) ||
        (txn.externalReference || "").toLowerCase().includes(q);

      let matchesStatus = true;
      if (salesStatusFilter === "PAID") {
        matchesStatus = paidTxnIds.includes(txn.id);
      } else if (salesStatusFilter === "NOT_PAID") {
        matchesStatus = !paidTxnIds.includes(txn.id) && txn.status !== "Refunded" && txn.status !== "Chargeback";
      } else if (salesStatusFilter !== "ALL") {
        matchesStatus = txn.status === salesStatusFilter;
      }

      return matchesSearch && matchesStatus;
    });
  }, [clientTxns, salesSearch, salesStatusFilter, paidTxnIds]);

  // Loading Screen
  if (isLoading || !clientUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="h-12 w-12 rounded-2xl bg-blue-600 text-white font-black flex items-center justify-center text-xl shadow-lg shadow-blue-500/20 animate-pulse mb-3">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Loading Merchant Financial Portal...
        </p>
      </div>
    );
  }

  // Reusable Comprehensive Transaction Breakdown Card
  const renderTransactionBreakdown = (
    txn: any,
    isPaid: boolean,
    onClose?: () => void
  ) => {
    const comm = calculateCommissionAndPayout(txn, clientUser);
    const isRefunded = txn.status === "Refunded";
    const isChargeback = txn.status === "Chargeback";
    const voucher = txn.voucherNumber || txn.id;
    const extRef = txn.externalReference || "";
    const notifFee = Number(txn.notificationCharges) || (isChargeback ? 90 : 40);
    const disputeDeduction = isPaid ? notifFee : comm.refundCalculation.totalClientDeduction;

    return (
      <div className="p-4 sm:p-5 bg-gradient-to-b from-blue-50/50 via-white to-slate-50/80 border-l-4 border-l-blue-600 rounded-r-xl space-y-4 shadow-inner">
        {/* Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-blue-600" />
              Itemized Settlement Breakdown
            </span>
            <span className="font-mono font-bold px-2 py-0.5 rounded text-[11px] bg-blue-100 text-blue-800 border border-blue-200">
              {voucher}
            </span>
            {extRef && (
              <span className="text-slate-500 font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Ext Ref: {extRef}
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                isPaid
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              {isPaid ? "DISBURSED TO BANK" : "PENDING DISBURSEMENT"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span>Processor: <strong className="text-slate-700">{txn.paymentProcessorName || "Adyen Global Checkout"}</strong></span>
            <span>•</span>
            <span>Settled: <strong className="text-slate-700 font-mono">{txn.transactionDate} {txn.time || ""}</strong></span>
          </div>
        </div>

        {/* 6-Step Financial Flow Calculation Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          {/* 1. Gross Volume */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              1. Gross Amount
            </span>
            <span className="text-sm font-black font-mono text-slate-900 block">
              ${Number(txn.amount).toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">
              100% order volume
            </span>
          </div>

          {/* 2. Processor Fee */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              2. Processor Fee
            </span>
            <span className="text-sm font-black font-mono text-rose-600 block">
              -${Number(txn.additionalFee || 0).toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500 mt-1 block font-medium truncate" title={comm.feesBear === "No" ? "Absorbed by Company" : "Deducted from Client"}>
              {comm.feesBear === "No" ? "Absorbed (0% Client)" : "Deducted from Client"}
            </span>
          </div>

          {/* 3. Net Receivable Base */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              3. Net Receivable
            </span>
            <span className="text-sm font-black font-mono text-slate-800 block">
              ${comm.netReceivable.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Gross − Processor Fee
            </span>
          </div>

          {/* 4. Combined Commission */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              4. Commission
            </span>
            <span className="text-sm font-black font-mono text-rose-600 block">
              -${comm.totalCommissionAmount.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500 mt-1 block truncate">
              Rate: {comm.commissionStructure === "TWO_PARTY" ? `${Number(((parseFloat(comm.ourCommissionRate) || 0) + (parseFloat(comm.thirdPartyCommissionRate) || 0)).toFixed(2))}%` : comm.commissionRate}
            </span>
          </div>

          {/* 5. Security Reserve */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              5. Reserve Held
            </span>
            <span className="text-sm font-black font-mono text-amber-600 block">
              -${comm.reserveAmount.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Escrow: {comm.reserveRate}
            </span>
          </div>

          {/* 6. Net Merchant Settlement */}
          <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-blue-700 block mb-0.5">
              6. Net Payout
            </span>
            <span className="text-sm font-black font-mono text-blue-700 block">
              ${comm.clientPayout.toFixed(2)}
            </span>
            <span className="text-[10px] font-bold text-blue-600 mt-1 block truncate">
              {isPaid ? "Disbursed to Bank" : "In Account Balance"}
            </span>
          </div>
        </div>

        {/* Dispute & Refund Breakdown (When Marked as Refunded or Chargeback at Our End) */}
        {(isRefunded || isChargeback) && (
          <div
            className={`p-3.5 rounded-xl border shadow-2xs ${
              isChargeback
                ? "bg-purple-50/80 border-purple-200 text-purple-900"
                : "bg-rose-50/80 border-rose-200 text-rose-900"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-current/15">
              <div className="flex items-center space-x-2">
                {isChargeback ? (
                  <ShieldAlert className="w-4 h-4 text-purple-700" />
                ) : (
                  <RotateCcw className="w-4 h-4 text-rose-700" />
                )}
                <span className="font-bold text-xs uppercase tracking-wider">
                  {isChargeback
                    ? "Chargeback & Dispute Settlement Action"
                    : "Customer Refund Settlement Action"}
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white/90 border border-current">
                Selected at Desk: {txn.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-white/95 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Settlement Recovery Policy
                </span>
                <span className="font-semibold text-slate-800 text-[11px] block mt-0.5">
                  {comm.refundCalculation.methodName}
                </span>
              </div>
              <div className="bg-white/95 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  {isChargeback ? "Dispute & Alert Fee" : "Alert Notification Fee"}
                </span>
                <span className="font-mono font-black text-rose-600 text-xs block mt-0.5">
                  -${notifFee.toFixed(2)}
                </span>
              </div>
              <div className="bg-white/95 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Total Ledger Deduction
                </span>
                <span className="font-mono font-black text-rose-700 text-xs block mt-0.5">
                  -${disputeDeduction.toFixed(2)}
                </span>
              </div>
            </div>

            {txn.notes && (
              <p className="text-[11px] text-slate-600 mt-2 italic bg-white/60 p-2 rounded border border-current/10">
                Desk Notes: {txn.notes}
              </p>
            )}
          </div>
        )}

        {/* Footer Meta & Copy Tools */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>Customer: <strong className="text-slate-800">{txn.customerName || "Customer Direct"}</strong></span>
            <span>•</span>
            <span>Method: <strong className="text-slate-800">{txn.paymentMethodName || "Direct"}</strong></span>
            <span>•</span>
            <span>Deposit Status: <strong className="text-slate-800">{txn.depositedStatus || "Deposited"}</strong></span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCopy(voucher);
              }}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition text-[11px] font-semibold shadow-2xs cursor-pointer"
            >
              {copiedText === voucher ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-slate-500" />
                  <span>Copy Voucher</span>
                </>
              )}
            </button>

            {extRef && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopy(extRef);
                }}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition text-[11px] font-semibold shadow-2xs cursor-pointer"
              >
                {copiedText === extRef ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-500" />
                    <span>Copy Ref</span>
                  </>
                )}
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 transition text-[11px] font-bold cursor-pointer"
              >
                Close Breakdown
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand & Client Indicator */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base font-black text-slate-900 tracking-tight">
                  {clientUser.name}
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {clientUser.clientCode}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Active</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Gateway Processor: <span className="font-semibold text-slate-700">{clientUser.paymentProcessorName || "Adyen Gateway"}</span>
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                loadPortalData();
                refreshClientProfile();
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-xs"
              title="Refresh Realtime Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isDataLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>

            <button
              onClick={clientLogout}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-black transition shadow-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
        {/* KPI Financial Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Available Payout Balance */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Net Available Balance
              </span>
              <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight">
                ${metrics.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
                {metrics.effectivePrevBal > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                    Closing Bal: ${metrics.effectivePrevBal.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Total Sales Volume */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Volume
              </span>
              <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-xl font-black text-slate-900 tracking-tight">
                ${metrics.totalReceived.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {clientTxns.filter((t) => t.direction !== "Sent").length} Sales Orders
              </p>
            </div>
          </div>

          {/* Card 3: Processor Fees */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Processor Fees
              </span>
              <div className="h-7 w-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-xl font-black text-slate-700 tracking-tight">
                -${metrics.totalProcessorFees.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Borne by merchant: {clientUser.feesBear}
              </p>
            </div>
          </div>

          {/* Card 4: Security Reserves Held */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Reserves Held
              </span>
              <div className="h-7 w-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-xl font-black text-amber-600 tracking-tight">
                ${metrics.totalReserves.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Escrow Rate: {clientUser.reservePercent}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 bg-white rounded-t-xl px-4 pt-3 flex items-center justify-between flex-wrap gap-2 shadow-2xs">
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setActiveTab("ledger")}
              className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 cursor-pointer ${
                activeTab === "ledger"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Settlement Ledger</span>
            </button>

            <button
              onClick={() => setActiveTab("sales")}
              className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 cursor-pointer ${
                activeTab === "sales"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Sales Orders & Inflows</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-600">
                {clientTxns.filter((t) => t.direction !== "Sent").length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("disbursements")}
              className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 cursor-pointer ${
                activeTab === "disbursements"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Payout Disbursements</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-600">
                {clientCustomPayouts.length + paidTxnIds.filter((id) => clientTxns.some((t) => t.id === id)).length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("agreement")}
              className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 cursor-pointer ${
                activeTab === "agreement"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Account Terms & Policy</span>
            </button>
          </div>

          {/* Month Selector when on ledger tab */}
          {activeTab === "ledger" && (
            <div className="flex items-center space-x-2 pb-2">
              <span className="text-xs font-bold text-slate-500 flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Statement Month:</span>
              </span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {availableMonths.map((m) => {
                  const [y, mm] = m.split("-");
                  const d = new Date(Number(y), Number(mm) - 1, 1);
                  const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
                  return (
                    <option key={m} value={m}>
                      {label} ({m})
                    </option>
                  );
                })}
              </select>

              <button
                onClick={exportLedgerCsv}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                title="Download Statement CSV"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>

              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                title="Print Statement"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: SETTLEMENT LEDGER (PROPER 5 COLUMNS) */}
        {activeTab === "ledger" && (
          <div className="bg-white border border-slate-200 rounded-b-xl shadow-xs overflow-hidden">
            {/* Monthly Summary Strip */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Opening Balance
                </span>
                <span className={`text-xs font-black ${activeMonthSummary.openingBalance < 0 ? "text-rose-600" : "text-slate-800"}`}>
                  ${activeMonthSummary.openingBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Gross Collected
                </span>
                <span className="text-xs font-black text-slate-900">
                  ${activeMonthSummary.grossVolume.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Processor Fees
                </span>
                <span className="text-xs font-black text-rose-600">
                  -${activeMonthSummary.merchantFees.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Reserves Held
                </span>
                <span className="text-xs font-black text-amber-600">
                  -${activeMonthSummary.reservesHeld.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Payouts Cleared
                </span>
                <span className="text-xs font-black text-blue-600">
                  -${activeMonthSummary.payoutsDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-emerald-200 bg-emerald-50/50">
                <span className="text-[10px] uppercase font-bold text-emerald-700 block">
                  Month Closing Due
                </span>
                <span className="text-xs font-black text-emerald-700">
                  ${activeMonthSummary.closingBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Ledger Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 uppercase tracking-wider text-[11px] font-black">
                    <th className="py-3 px-4 w-44">Date & Time</th>
                    <th className="py-3 px-4">Particulars</th>
                    <th className="py-3 px-4 text-right w-36 text-rose-700">Debit (-)</th>
                    <th className="py-3 px-4 text-right w-36 text-emerald-700">Credit (+)</th>
                    <th className="py-3 px-4 text-right w-44 text-slate-900">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {activeMonthEntries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                        No transactions recorded for {selectedMonth}.
                      </td>
                    </tr>
                  ) : (
                    activeMonthEntries.map((entry) => {
                      const isOpening = entry.type === "OPENING";
                      const isDisbursed = entry.type === "PAYOUT" || entry.type === "CUSTOM_PAYOUT";
                      const isRefund = entry.type === "REFUND";
                      const isExpanded = expandedLedgerIds.includes(entry.id);
                      const hasTxn = !!entry.rawTxn;

                      return (
                        <React.Fragment key={entry.id}>
                          <tr
                            className={`hover:bg-slate-50 transition ${
                              isOpening ? "bg-slate-50/70 font-semibold" : ""
                            } ${isExpanded ? "bg-blue-50/40" : ""}`}
                          >
                            {/* Column 1: Date & Time */}
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {entry.dateTime || `${entry.date} ${entry.time}`}
                            </td>

                            {/* Column 2: Particulars */}
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {entry.voucherNumber && (
                                  <span className="font-mono font-bold text-slate-900 shrink-0">
                                    {entry.voucherNumber}
                                  </span>
                                )}
                                <span
                                  className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                    entry.type === "TXN"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : entry.type === "PAYOUT" || entry.type === "CUSTOM_PAYOUT"
                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                      : entry.type === "REFUND"
                                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                                      : "bg-slate-100 text-slate-600 border border-slate-200"
                                  }`}
                                >
                                  {entry.type}
                                </span>
                                {hasTxn && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandLedger(entry.id)}
                                    className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${
                                      isExpanded
                                        ? "bg-blue-600 text-white border-blue-600"
                                        : "bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-200"
                                    }`}
                                    title="View transaction breakdown"
                                  >
                                    <span>Breakdown</span>
                                    <ChevronDown
                                      className={`w-3 h-3 transition-transform duration-200 ${
                                        isExpanded ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {entry.description}
                                {entry.method && (
                                  <span className="text-slate-400 ml-1.5">• Method: {entry.method}</span>
                                )}
                              </div>
                            </td>

                            {/* Column 3: Debit (-) */}
                            <td className="py-3 px-4 text-right font-mono text-xs whitespace-nowrap">
                              {entry.debit > 0 ? (
                                <span className="font-bold text-rose-600">
                                  -${entry.debit.toFixed(2)}
                                </span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>

                            {/* Column 4: Credit (+) */}
                            <td className="py-3 px-4 text-right font-mono text-xs whitespace-nowrap">
                              {entry.credit > 0 ? (
                                <span className="font-bold text-emerald-600">
                                  +${entry.credit.toFixed(2)}
                                </span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>

                            {/* Column 5: Total / Running Balance */}
                            <td className="py-3 px-4 text-right font-mono text-xs whitespace-nowrap">
                              <span
                                className={`font-black ${
                                  entry.runningBalance < 0
                                    ? "text-rose-600"
                                    : entry.runningBalance > 0
                                    ? "text-slate-900"
                                    : "text-slate-500"
                                }`}
                              >
                                ${entry.runningBalance.toFixed(2)}
                              </span>
                            </td>
                          </tr>

                          {/* Expanded Breakdown Section for Ledger Entry */}
                          {isExpanded && entry.rawTxn && (
                            <tr className="bg-slate-50/70 border-b border-slate-200">
                              <td colSpan={5} className="p-0">
                                {renderTransactionBreakdown(
                                  entry.rawTxn,
                                  paidTxnIds.includes(entry.rawTxn.id),
                                  () => toggleExpandLedger(entry.id)
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
                <tfoot className="bg-slate-100/80 border-t-2 border-slate-200 text-xs font-black text-slate-900">
                  <tr>
                    <td colSpan={2} className="py-3 px-4 uppercase tracking-wider text-[11px] text-slate-700">
                      Total Activity for Month ({selectedMonth})
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-rose-600">
                      -${activeMonthEntries.filter((e) => e.type !== "OPENING").reduce((s, e) => s + e.debit, 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-600">
                      +${activeMonthEntries.filter((e) => e.type !== "OPENING").reduce((s, e) => s + e.credit, 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 text-sm">
                      ${activeMonthSummary.closingBalance.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: SALES ORDERS & INFLOWS */}
        {activeTab === "sales" && (
          <div className="bg-white border border-slate-200 rounded-b-xl shadow-xs overflow-hidden">
            {/* Filter Bar */}
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search voucher, customer name, ref..."
                  value={salesSearch}
                  onChange={(e) => setSalesSearch(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Filter Status:</span>
                <select
                  value={salesStatusFilter}
                  onChange={(e) => setSalesStatusFilter(e.target.value)}
                  className="text-xs font-bold px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  <option value="ALL">All Transactions</option>
                  <option value="PAID">Disbursed / Paid</option>
                  <option value="NOT_PAID">Unpaid / In Settlement</option>
                  <option value="Refunded">Refunded</option>
                  <option value="Chargeback">Chargeback</option>
                </select>
              </div>
            </div>

            {/* Sales Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 uppercase tracking-wider text-[11px] font-black">
                    <th className="py-3 px-4">Voucher / Ref</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4 text-right">Gross</th>
                    <th className="py-3 px-4 text-right">Fee</th>
                    <th className="py-3 px-4 text-right text-slate-700">Commission</th>
                    <th className="py-3 px-4 text-right">Reserve</th>
                    <th className="py-3 px-4 text-right text-blue-700">Net Payout</th>
                    <th className="py-3 px-4 text-center">Payout Status</th>
                    <th className="py-3 px-4 text-center">Refund / Chargeback</th>
                    <th className="py-3 px-4 text-center w-28">Breakdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredSales.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400 text-xs">
                        No transactions found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredSales.map((txn) => {
                      const comm = calculateCommissionAndPayout(txn, clientUser);
                      const isPaid = paidTxnIds.includes(txn.id);
                      const isExpanded = expandedSalesTxnIds.includes(txn.id);
                      const isRefunded = txn.status === "Refunded";
                      const isChargeback = txn.status === "Chargeback";

                      return (
                        <React.Fragment key={txn.id}>
                          <tr
                            onClick={() => toggleExpandSalesTxn(txn.id)}
                            className={`cursor-pointer transition ${
                              isExpanded ? "bg-blue-50/40" : "hover:bg-slate-50"
                            }`}
                          >
                            <td className="py-3 px-4">
                              <span className="font-mono font-bold text-slate-900 block">
                                {txn.voucherNumber || txn.id}
                              </span>
                              {txn.externalReference && (
                                <span className="text-[10px] text-slate-400 block truncate max-w-[130px]">
                                  {txn.externalReference}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {txn.transactionDate}
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-bold text-slate-800 block truncate max-w-[150px]">
                                {txn.customerName || "Customer Direct"}
                              </span>
                              <span className="text-[10px] text-slate-400 block truncate max-w-[150px]">
                                {txn.paymentMethodName || txn.paymentProcessorName}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                              ${Number(txn.amount).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                              ${Number(txn.additionalFee || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-rose-600 whitespace-nowrap">
                              -${comm.totalCommissionAmount.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-amber-600 whitespace-nowrap">
                              ${comm.reserveAmount.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-blue-600 whitespace-nowrap">
                              ${comm.clientPayout.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              {isPaid ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  PAID
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  NOT_PAID
                                </span>
                              )}
                            </td>
                            {/* Column 10: Refund / Chargeback (Replaces Release column) */}
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              {isRefunded ? (
                                <div className="inline-flex flex-col items-center">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center space-x-1">
                                    <RotateCcw className="w-2.5 h-2.5 text-rose-600" />
                                    <span>REFUNDED</span>
                                  </span>
                                  <span className="text-[9px] text-rose-600 font-mono mt-0.5 font-semibold">
                                    -${(Number(txn.notificationCharges) || 40).toFixed(2)} Alert Fee
                                  </span>
                                </div>
                              ) : isChargeback ? (
                                <div className="inline-flex flex-col items-center">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center space-x-1">
                                    <ShieldAlert className="w-2.5 h-2.5 text-purple-600" />
                                    <span>CHARGEBACK</span>
                                  </span>
                                  <span className="text-[9px] text-purple-700 font-mono mt-0.5 font-semibold">
                                    -${(Number(txn.notificationCharges) || 90).toFixed(2)} Dispute Fee
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-300 font-medium">—</span>
                              )}
                            </td>
                            {/* Column 11: Breakdown Action */}
                            <td
                              className="py-3 px-4 text-center whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleExpandSalesTxn(txn.id)}
                                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                                  isExpanded
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200"
                                }`}
                                title="View full financial breakdown"
                              >
                                <span>Breakdown</span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                    isExpanded ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                            </td>
                          </tr>

                          {/* Expanded Full Settlement Breakdown Row */}
                          {isExpanded && (
                            <tr className="bg-slate-50/70 border-b border-slate-200">
                              <td colSpan={11} className="p-0">
                                {renderTransactionBreakdown(
                                  txn,
                                  isPaid,
                                  () => toggleExpandSalesTxn(txn.id)
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: DISBURSEMENTS HISTORY */}
        {activeTab === "disbursements" && (
          <div className="bg-white border border-slate-200 rounded-b-xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Payout Disbursements & Wire Records
                </h3>
                <p className="text-[11px] text-slate-500">
                  Record of all settlements transferred to your business banking accounts.
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Disbursed</span>
                <span className="text-sm font-black text-blue-600">
                  ${metrics.totalClearedDisbursements.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 uppercase tracking-wider text-[11px] font-black">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Disbursement Ref</th>
                    <th className="py-3 px-4">Transfer Method</th>
                    <th className="py-3 px-4 text-right">Amount Disbursed</th>
                    <th className="py-3 px-4 text-center">Settlement Status</th>
                    <th className="py-3 px-4">Memo & Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {clientCustomPayouts.length === 0 &&
                  paidTxnIds.filter((id) => clientTxns.some((t) => t.id === id)).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                        No cleared disbursements on file yet.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {/* Custom Payouts */}
                      {clientCustomPayouts.map((cp) => (
                        <tr key={cp.id || cp.salesLogId} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                            {cp.paidAt || cp.createdAt || "Settled"}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {cp.salesLogId}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700">
                            {cp.payoutMethod || "Wire Transfer"}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                            ${Number(cp.clientPayout || 0).toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              CLEARED / PAID
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {cp.notes || "Custom Payout Disbursed"}
                          </td>
                        </tr>
                      ))}

                      {/* Transaction Level Cleared Disbursements */}
                      {clientTxns
                        .filter((t) => paidTxnIds.includes(t.id) && t.status !== "Refunded" && t.status !== "Chargeback")
                        .map((txn) => {
                          const comm = calculateCommissionAndPayout(txn, clientUser);
                          return (
                            <tr key={`paid-${txn.id}`} className="hover:bg-slate-50 transition">
                              <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                {txn.createdAt || `${txn.transactionDate} 12:00:00`}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                DISB-{txn.voucherNumber || txn.id}
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-700">
                                {(txn as any)?.payoutMethodName || clientUser.paymentProcessorName || "Direct Settlement"}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                                ${comm.clientPayout.toFixed(2)}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  CLEARED / PAID
                                </span>
                              </td>
                              <td className="py-3 px-4 text-slate-500 text-[11px]">
                                Sales Settlement Voucher {txn.voucherNumber || txn.id} (Customer: {txn.customerName || "Direct"})
                              </td>
                            </tr>
                          );
                        })}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: MERCHANT AGREEMENT & RATES */}
        {activeTab === "agreement" && (
          <div className="bg-white border border-slate-200 rounded-b-xl shadow-xs p-6 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
                Merchant Profile & Commercial Terms
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Authorized financial schedule governing payouts, escrow reserves, and chargeback policies.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Box 1: Account Identification */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  Account Registration
                </span>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Merchant Name:</span>
                    <span className="font-bold text-slate-900">{clientUser.name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Client Code:</span>
                    <span className="font-mono font-bold text-blue-600">{clientUser.clientCode}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Primary Contact Email:</span>
                    <span className="font-medium text-slate-900">{clientUser.email || "On File"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Authorized Portal Login:</span>
                    <span className="font-medium text-slate-900">{clientUser.loginEmail || clientUser.email}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Assigned Payment Processor:</span>
                    <span className="font-bold text-slate-900">{clientUser.paymentProcessorName || "Adyen Gateway"}</span>
                  </div>
                </div>
              </div>

              {/* Box 2: Commercial Payout Terms */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  Settlement & Deduction Rates
                </span>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Platform Commission Rate:</span>
                    <span className="font-bold text-slate-900">{combinedCommissionRate}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Security Reserve (Escrow):</span>
                    <span className="font-bold text-amber-600">{clientUser.reservePercent}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Merchant Bears Processor Fees:</span>
                    <span className="font-bold text-slate-900">{clientUser.feesBear}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Refund Recovery Policy:</span>
                    <span className="font-bold text-slate-900">{clientUser.refundMethod || "Method 1 (50% Fee Recovery)"}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Mandatory Chargeback Surcharge:</span>
                    <span className="font-bold text-rose-600">$50.00 + $40.00 Alert Fee</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Merchant Portal • End-to-End Encrypted Double-Entry Financials</span>
          </div>
          <div>
            <span>Connected as {clientUser.name} ({clientUser.clientCode})</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
