"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  INITIAL_CLIENTS,
  INITIAL_SALES_LOGS,
  INITIAL_PAYOUT_METHODS,
  Client,
  SalesLog,
  PayoutMethod,
} from "@/lib/initialData";
import { calculateCommissionAndPayout, CALCULATION_METHODS } from "@/lib/foundapay";
import ClientSearchSelector from "@/components/ClientSearchSelector";
import {
  Banknote,
  Search,
  Download,
  CheckCircle2,
  Check,
  Lock,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Percent,
  Clock,
  ShieldAlert,
  RotateCcw,
  X,
  Undo2,
  Trash2,
  Layers,
  CheckSquare,
  PlusCircle,
  CalendarDays,
  FileSpreadsheet,
  Printer,
  BookOpen,
  Eye,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";

export default function PayoutsPage() {
  const { canView, canEdit } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [salesLogs, setSalesLogs] = useState<SalesLog[]>([]);
  const [payoutMethods, setPayoutMethods] = useState<PayoutMethod[]>([]);
  const [payoutRecords, setPayoutRecords] = useState<any[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("cli-1");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);
  const [paidTxnIds, setPaidTxnIds] = useState<string[]>([]);
  const [alertNotice, setAlertNotice] = useState<string | null>(null);
  const [refundingItem, setRefundingItem] = useState<SalesLog | null>(null);
  const [refundNotes, setRefundNotes] = useState<string>("Customer requested refund / settlement reversal");

  // Expanded uncollapsed row state & notification charges
  const [expandedTxnIds, setExpandedTxnIds] = useState<string[]>([]);
  const [notificationChargesMap, setNotificationChargesMap] = useState<Record<string, number>>({});

  const toggleExpandRow = (txnId: string) => {
    setExpandedTxnIds((prev) =>
      prev.includes(txnId) ? prev.filter((id) => id !== txnId) : [...prev, txnId]
    );
  };

  const getNotificationCharge = (txn: SalesLog) => {
    if (typeof notificationChargesMap[txn.id] === "number") {
      return notificationChargesMap[txn.id];
    }
    if (typeof txn.notificationCharges === "number" && txn.notificationCharges > 0) {
      if (txn.status === "Chargeback" && txn.notificationCharges >= 50) {
        return txn.notificationCharges - 50;
      }
      return txn.notificationCharges;
    }
    return 40; // Default $40 alert fee
  };

  const setNotificationCharge = (txnId: string, value: number) => {
    setNotificationChargesMap((prev) => ({
      ...prev,
      [txnId]: value,
    }));
  };

  // Multi-select state
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);

  // Custom payout modal state
  const [customPayoutModalOpen, setCustomPayoutModalOpen] = useState(false);
  const [customPayoutAmount, setCustomPayoutAmount] = useState<string>("");
  const [customPayoutMethod, setCustomPayoutMethod] = useState<string>("Wire Transfer");
  const [customPayoutNotes, setCustomPayoutNotes] = useState<string>("");
  const [customPayoutDate, setCustomPayoutDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  // Monthly Ledger modal state
  const [monthlyLedgerOpen, setMonthlyLedgerOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [ledgerViewTab, setLedgerViewTab] = useState<"itemized" | "monthly_overview">("itemized");

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3500);
  };

  const loadPayoutsFromMysql = () => {
    fetch("/api/data", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data && !res.fallback) {
          if (res.data.clients) {
            setClients(res.data.clients);
            try {
              localStorage.setItem("erp_master_clients", JSON.stringify(res.data.clients));
            } catch {}
          }
          if (res.data.salesLogs) {
            setSalesLogs(res.data.salesLogs);
            try {
              localStorage.setItem("erp_sales_logs", JSON.stringify(res.data.salesLogs));
            } catch {}
          }
          if (res.data.paidPayoutIds) setPaidTxnIds(res.data.paidPayoutIds);
          if (res.data.payoutMethods) setPayoutMethods(res.data.payoutMethods);
          if (res.data.payoutRecords) setPayoutRecords(res.data.payoutRecords);
        }
      })
      .catch((e) => console.error("MySQL payouts load error:", e));
  };

  useEffect(() => {
    try {
      const storedClients = localStorage.getItem("erp_master_clients");
      if (storedClients) setClients(JSON.parse(storedClients));
      const storedLogs = localStorage.getItem("erp_sales_logs");
      if (storedLogs) setSalesLogs(JSON.parse(storedLogs));
      const storedPaid = localStorage.getItem("erp_paid_payout_ids");
      if (storedPaid) setPaidTxnIds(JSON.parse(storedPaid));
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    loadPayoutsFromMysql();

    const handleSync = () => loadPayoutsFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || clients[0];
  }, [clients, selectedClientId]);

  // Client-specific transactions
  const clientTxns = useMemo(() => {
    if (!selectedClient) return [];
    return salesLogs.filter(
      (txn) =>
        txn.clientId === selectedClient.id ||
        txn.clientName?.toLowerCase() === selectedClient.name.toLowerCase()
    );
  }, [salesLogs, selectedClient]);

  // Custom disbursements for this client
  const clientCustomPayouts = useMemo(() => {
    if (!selectedClient) return [];
    return payoutRecords.filter(
      (p) =>
        p.clientId === selectedClient.id &&
        (String(p.salesLogId).startsWith("DISBURSE-") || String(p.salesLogId).startsWith("CUSTOM-"))
    );
  }, [payoutRecords, selectedClient]);

  // Financial aggregates for this client
  const clientStats = useMemo(() => {
    let totalReceived = 0;
    let pendingPayouts = 0;
    let totalReserves = 0;
    let ourProfit = 0;
    let totalThirdPartyCommission = 0;
    let totalRefundDebits = 0;
    let refundedCount = 0;
    let unreleasedPayouts = 0;
    let unreleasedCount = 0;

    clientTxns.forEach((txn) => {
      const amt = Number(txn.amount) || 0;
      const isPaid = paidTxnIds.includes(txn.id);
      let fee = 40;
      if (typeof txn.notificationCharges === "number" && txn.notificationCharges > 0) {
        fee = txn.notificationCharges;
      } else if (typeof notificationChargesMap[txn.id] === "number") {
        fee = notificationChargesMap[txn.id] + (txn.status === "Chargeback" ? 50 : 0);
      } else {
        fee = txn.status === "Chargeback" ? 90 : 40;
      }
      const comm = calculateCommissionAndPayout(txn, selectedClient, fee);

      if (txn.status === "Refunded" || txn.status === "Chargeback") {
        refundedCount += 1;
        // If transaction was already paid, only cut the fee ($40 Alert Fee for refund, or $90 with +$50 mandatory for chargeback)
        const clawbackAmt = isPaid ? fee : comm.refundCalculation.totalClientDeduction;
        totalRefundDebits += clawbackAmt;
        if (isPaid && txn.depositedStatus === "Deposited") {
          totalReceived += amt;
        }
      } else if (txn.direction === "Received" && txn.status === "Captured") {
        // Only transactions marked "Deposited" count toward client payout balance
        if (txn.depositedStatus === "Deposited") {
          totalReceived += amt;

          if (txn.releaseStatus === "Released") {
            if (!isPaid) {
              pendingPayouts += comm.clientPayout;
              totalReserves += comm.reserveAmount;
              ourProfit += comm.ourCommissionAmount;
              totalThirdPartyCommission += comm.thirdPartyCommissionAmount;
            }
          } else {
            if (!isPaid) {
              unreleasedPayouts += comm.clientPayout;
              unreleasedCount += 1;
            }
          }
        }
      }
    });

    // Custom disbursements for this client that are paid
    const customPayoutsDisbursed = clientCustomPayouts
      .filter((p) => p.isPaid)
      .reduce((sum, p) => sum + (Number(p.clientPayout) || 0), 0);

    // Outbound disbursements for this client (direction: "Sent")
    const totalOutboundDisbursed = clientTxns
      .filter((txn) => txn.direction === "Sent" && txn.status !== "Refunded")
      .reduce((sum, txn) => sum + (Number(txn.amount) || 0), 0);

    const prevBalId = `PREV-BAL-${selectedClient?.id}`;
    const isPrevPaid = paidTxnIds.includes(prevBalId);
    const rawPrevBal = Number(selectedClient?.previousBalance) || 0;
    const effectivePrevBal = isPrevPaid ? 0 : rawPrevBal;
    const totalPayoutBalance = Math.max(
      0,
      pendingPayouts + effectivePrevBal - totalRefundDebits - customPayoutsDisbursed - totalOutboundDisbursed
    );

    return {
      totalReceived,
      pendingPayouts,
      unreleasedPayouts,
      unreleasedCount,
      previousBalance: rawPrevBal,
      isPrevPaid,
      effectivePrevBal,
      customPayoutsDisbursed,
      totalOutboundDisbursed,
      totalPayoutBalance,
      totalReserves,
      ourProfit,
      totalThirdPartyCommission,
      totalRefundDebits,
      refundedCount,
    };
  }, [clientTxns, selectedClient, paidTxnIds, clientCustomPayouts, notificationChargesMap]);

  // Check if Two-Party Commission is active for this client
  const isTwoParty = useMemo(() => {
    if (!selectedClient) return false;
    const isStructureTwoParty = selectedClient.commissionStructure === "TWO_PARTY";
    const thirdPartyPct = parseFloat(String(selectedClient.thirdPartyCommissionPercent || "0").replace("%", "")) || 0;
    return isStructureTwoParty || thirdPartyPct > 0;
  }, [selectedClient]);

  // Count of transactions not yet deposited for this client
  const pendingDepositCount = useMemo(() => {
    return clientTxns.filter((t) => t.direction !== "Sent" && t.depositedStatus !== "Deposited").length;
  }, [clientTxns]);

  const filteredTxns = useMemo(() => {
    return clientTxns.filter((txn) => {
      // Only inbound transactions are eligible for payout calculation
      if (txn.direction === "Sent") return false;
      // NEW RULE: Only transactions explicitly marked "Deposited" appear on the Payout tab
      if (txn.depositedStatus !== "Deposited") return false;
      const q = search.toLowerCase();
      const matchesSearch =
        txn.voucherNumber?.toLowerCase().includes(q) ||
        txn.id.toLowerCase().includes(q) ||
        (txn.customerName || "").toLowerCase().includes(q) ||
        (txn.externalReference || "").toLowerCase().includes(q);
      let matchesStatus = true;
      if (statusFilter === "RELEASED") {
        matchesStatus = txn.releaseStatus === "Released";
      } else if (statusFilter === "UNRELEASED") {
        matchesStatus = txn.releaseStatus !== "Released";
      } else if (statusFilter !== "ALL") {
        matchesStatus = txn.status === statusFilter;
      }
      return matchesSearch && matchesStatus;
    });
  }, [clientTxns, search, statusFilter]);

  // Filtered custom disbursements
  const filteredCustomPayouts = useMemo(() => {
    return clientCustomPayouts.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        p.salesLogId.toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q) ||
        (p.payoutMethod || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "Captured" && p.isPaid) ||
        (statusFilter === "Pending" && !p.isPaid);
      return matchesSearch && matchesStatus;
    });
  }, [clientCustomPayouts, search, statusFilter]);

  // Filtered outbound transactions (direction: "Sent")
  const filteredOutboundTxns = useMemo(() => {
    return clientTxns.filter((txn) => {
      if (txn.direction !== "Sent") return false;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        txn.voucherNumber?.toLowerCase().includes(q) ||
        txn.id.toLowerCase().includes(q) ||
        (txn.customerName || "").toLowerCase().includes(q) ||
        (txn.notes || "").toLowerCase().includes(q);
      let matchesStatus = true;
      if (statusFilter === "RELEASED") {
        matchesStatus = txn.releaseStatus === "Released";
      } else if (statusFilter === "UNRELEASED") {
        matchesStatus = txn.releaseStatus !== "Released";
      } else if (statusFilter !== "ALL") {
        matchesStatus = txn.status === statusFilter;
      }
      return matchesSearch && matchesStatus;
    });
  }, [clientTxns, search, statusFilter]);

  // Visible row IDs eligible for multi-select
  const visibleRowIds = useMemo(() => {
    const ids: string[] = [];
    if (selectedClient && Number(selectedClient.previousBalance) !== 0) {
      const prevBalId = `PREV-BAL-${selectedClient.id}`;
      const q = search.toLowerCase();
      if (!q || "previous opening balance carried forward".includes(q) || prevBalId.toLowerCase().includes(q)) {
        ids.push(prevBalId);
      }
    }
    filteredTxns.forEach((t) => {
      if (t.status !== "Refunded" && t.status !== "Chargeback") ids.push(t.id);
    });
    filteredCustomPayouts.forEach((c) => ids.push(c.salesLogId));
    filteredOutboundTxns.forEach((o) => ids.push(o.id));
    return ids;
  }, [selectedClient, filteredTxns, filteredCustomPayouts, filteredOutboundTxns, search]);

  const isAllVisibleSelected =
    visibleRowIds.length > 0 && visibleRowIds.every((id) => selectedRowIds.includes(id));
  const isSomeVisibleSelected =
    visibleRowIds.some((id) => selectedRowIds.includes(id)) && !isAllVisibleSelected;

  const toggleSelectAllVisible = () => {
    if (isAllVisibleSelected) {
      setSelectedRowIds((prev) => prev.filter((id) => !visibleRowIds.includes(id)));
    } else {
      setSelectedRowIds((prev) => Array.from(new Set([...prev, ...visibleRowIds])));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Selected rows summary for bulk actions
  const selectedRowsSummary = useMemo(() => {
    let unpaidCount = 0;
    let paidCount = 0;
    let unreleasedCount = 0;
    let totalUnpaidPayout = 0;
    let totalAllPayout = 0;

    selectedRowIds.forEach((id) => {
      const isPaid = paidTxnIds.includes(id);
      let payoutAmt = 0;

      if (id.startsWith("PREV-BAL-")) {
        payoutAmt = Number(selectedClient?.previousBalance) || 0;
      } else if (id.startsWith("DISBURSE-") || id.startsWith("CUSTOM-")) {
        const custom = clientCustomPayouts.find((c) => c.salesLogId === id);
        payoutAmt = Number(custom?.clientPayout) || 0;
      } else {
        const txn = salesLogs.find((t) => t.id === id);
        if (txn && txn.status !== "Refunded" && txn.status !== "Chargeback") {
          const comm = calculateCommissionAndPayout(txn, selectedClient);
          payoutAmt = comm.clientPayout;
          if (txn.direction !== "Sent" && txn.releaseStatus !== "Released") {
            unreleasedCount++;
          }
        }
      }

      totalAllPayout += payoutAmt;
      if (isPaid) {
        paidCount++;
      } else {
        unpaidCount++;
        totalUnpaidPayout += payoutAmt;
      }
    });

    return {
      count: selectedRowIds.length,
      unpaidCount,
      paidCount,
      unreleasedCount,
      totalUnpaidPayout,
      totalAllPayout,
    };
  }, [selectedRowIds, paidTxnIds, selectedClient, clientCustomPayouts, salesLogs]);

  // Available Months for selectedClient
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const currentMonth = new Date().toISOString().slice(0, 7);
    monthSet.add(currentMonth);

    if (selectedClient?.createdAt) {
      monthSet.add(selectedClient.createdAt.slice(0, 7));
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
  }, [clientTxns, clientCustomPayouts, selectedClient]);

  useEffect(() => {
    if (!selectedMonth && availableMonths.length > 0) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [availableMonths, selectedMonth]);

  // Comprehensive Monthly Ledger & Statement roll-forward calculation
  const monthlyLedgerSummary = useMemo(() => {
    if (!selectedClient) return { monthlyList: [], itemizedEntriesByMonth: {} };

    const sortedChronologicalMonths = [...availableMonths].sort();
    let rollForwardBalance = Number(selectedClient.previousBalance) || 0;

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
      }>
    > = {};

    sortedChronologicalMonths.forEach((month, index) => {
      const monthStartBal = rollForwardBalance;
      const monthTxns = clientTxns.filter((t) => {
        if (!(t.transactionDate || "").startsWith(month)) return false;
        // Inbound txns must be deposited to count into the monthly settlement ledger balance
        if (t.direction !== "Sent" && t.depositedStatus !== "Deposited") return false;
        // NEW RULE: Inbound txns must be RELEASED to show in the client ledger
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
            description: txn.notes ? `Outbound Disbursement: ${txn.notes}` : `Outbound Payment to ${txn.customerName || selectedClient.name}`,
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

        const comm = calculateCommissionAndPayout(txn, selectedClient);
        const isPaid = paidTxnIds.includes(txn.id);

        grossVolume += gross;
        merchantFees += fee;
        netReceivable += Math.max(0, gross - fee);

        if (txn.status === "Refunded" || txn.status === "Chargeback") {
          const isTxnPaid = paidTxnIds.includes(txn.id);
          let notifFee = 40;
          if (typeof txn.notificationCharges === "number" && txn.notificationCharges > 0) {
            notifFee = txn.notificationCharges;
          } else if (typeof notificationChargesMap[txn.id] === "number") {
            notifFee = notificationChargesMap[txn.id] + (txn.status === "Chargeback" ? 50 : 0);
          } else {
            notifFee = txn.status === "Chargeback" ? 90 : 40;
          }
          const clawback = isTxnPaid ? notifFee : comm.refundCalculation.totalClientDeduction;

          refundDebits += clawback;
          currentRunningBal = Math.max(0, currentRunningBal - clawback);
          entries.push({
            id: `${txn.status === "Chargeback" ? "CB" : "REF"}-${txn.id}`,
            date: entryDate,
            time: entryTime,
            dateTime: cleanDt,
            type: "REFUND",
            voucherNumber: txn.voucherNumber || txn.id,
            description: isTxnPaid
              ? `${txn.status === "Chargeback" ? "Chargeback (Alert Fee + $50 Mandatory Fee)" : "Refund Alert Fee"} Debit ($${clawback.toFixed(2)})`
              : txn.status === "Chargeback"
              ? `Chargeback Debit (${comm.refundCalculation.methodName})`
              : `Refund Policy Debit (${comm.refundCalculation.methodName})`,
            gross: isTxnPaid ? 0 : gross,
            merchantFee: isTxnPaid ? 0 : fee,
            commission: 0,
            reserve: 0,
            debit: clawback,
            credit: 0,
            inflow: 0,
            outflow: clawback,
            runningBalance: currentRunningBal,
            status: txn.status.toUpperCase(),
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
            commission: comm.ourCommissionAmount,
            reserve: comm.reserveAmount,
            debit: 0,
            credit: comm.clientPayout,
            inflow: comm.clientPayout,
            outflow: 0,
            runningBalance: currentRunningBal,
            status: txn.status,
            method: txn.paymentMethodName || txn.paymentProcessorName,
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
              description: `Cleared Payout Disbursement to ${selectedClient.name}`,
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
              method: (txn as any)?.payoutMethodName || selectedClient.paymentProcessorName || "Direct Payout",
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

    return {
      monthlyList: monthlyList.reverse(),
      itemizedEntriesByMonth,
    };
  }, [availableMonths, selectedClient, clientTxns, clientCustomPayouts, paidTxnIds]);

  // Export Monthly Ledger to CSV
  const exportMonthlyLedgerCSV = () => {
    if (!selectedClient) return;

    if (ledgerViewTab === "monthly_overview" || selectedMonth === "ALL") {
      const headers = [
        "Month",
        "Opening Balance",
        "Txn Count",
        "Gross Volume",
        "Merchant Fees",
        "Net Receivable",
        "Commission Retained",
        "Reserves Held",
        "Net Payout Earned",
        "Refund Debits",
        "Disbursed Payouts",
        "Closing Balance",
      ];
      const rows = monthlyLedgerSummary.monthlyList.map((m) => [
        `"${m.monthName}"`,
        m.openingBalance.toFixed(2),
        m.txnCount,
        m.grossVolume.toFixed(2),
        m.merchantFees.toFixed(2),
        m.netReceivable.toFixed(2),
        m.ourCommission.toFixed(2),
        m.reservesHeld.toFixed(2),
        m.netPayoutEarned.toFixed(2),
        m.refundDebits.toFixed(2),
        m.payoutsDisbursed.toFixed(2),
        m.closingBalance.toFixed(2),
      ]);
      const csv =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csv));
      link.setAttribute(
        "download",
        `Monthly_Ledger_Summary_${selectedClient.name.replace(/\s+/g, "_")}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const entries = monthlyLedgerSummary.itemizedEntriesByMonth[selectedMonth] || [];
      const headers = [
        "Date & Time",
        "Voucher #",
        "Type",
        "Particulars",
        "Method",
        "Debit",
        "Credit",
        "Total",
        "Status",
      ];
      const rows = entries.map((e) => [
        `"${e.dateTime || `${e.date} ${e.time}`}"`,
        `"${e.voucherNumber}"`,
        `"${e.type}"`,
        `"${e.description.replace(/"/g, '""')}"`,
        `"${e.method || "Direct"}"`,
        e.debit > 0 ? e.debit.toFixed(2) : "0.00",
        e.credit > 0 ? e.credit.toFixed(2) : "0.00",
        e.runningBalance.toFixed(2),
        `"${e.status}"`,
      ]);
      const csv =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csv));
      link.setAttribute(
        "download",
        `Monthly_Statement_${selectedMonth}_${selectedClient.name.replace(/\s+/g, "_")}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Execute Batch Multi-Payout
  const handleBatchDisburse = async () => {
    if (!selectedRowIds.length) return;
    setIsProcessingBatch(true);

    try {
      const unpaidSelected = selectedRowIds.filter((id) => !paidTxnIds.includes(id));
      if (!unpaidSelected.length) {
        showAlert("All selected items are already marked as Paid.");
        setIsProcessingBatch(false);
        return;
      }

      if (clientStats.totalPayoutBalance <= 0) {
        showAlert(
          `Cannot disburse payout: "${selectedClient?.name || "Client"}" does not have any available payout balance ($0.00).`
        );
        setIsProcessingBatch(false);
        return;
      }

      const batchPayload: any[] = [];
      let totalDisbursedAmt = 0;

      unpaidSelected.forEach((id) => {
        if (id.startsWith("PREV-BAL-")) {
          const prevBalAmt = Number(selectedClient?.previousBalance) || 0;
          totalDisbursedAmt += prevBalAmt;
          batchPayload.push({
            salesLogId: id,
            clientId: selectedClient?.id,
            grossAmount: prevBalAmt,
            merchantFee: 0,
            clientPayout: prevBalAmt,
            reserveHeld: 0,
            ourCommission: 0,
            isPaid: 1,
            notes: "Opening balance payout disbursement",
          });
        } else if (id.startsWith("DISBURSE-") || id.startsWith("CUSTOM-")) {
          const custom = clientCustomPayouts.find((c) => c.salesLogId === id);
          if (custom) {
            totalDisbursedAmt += Number(custom.clientPayout) || 0;
            batchPayload.push({
              salesLogId: id,
              clientId: selectedClient?.id,
              grossAmount: Number(custom.grossAmount) || 0,
              merchantFee: 0,
              clientPayout: Number(custom.clientPayout) || 0,
              reserveHeld: 0,
              ourCommission: 0,
              isPaid: 1,
              notes: custom.notes,
              payoutMethod: custom.payoutMethod,
            });
          }
        } else {
          const matchedTxn = salesLogs.find((t) => t.id === id);
          if (matchedTxn) {
            const comm = calculateCommissionAndPayout(matchedTxn, selectedClient);
            totalDisbursedAmt += comm.clientPayout;
            batchPayload.push({
              salesLogId: id,
              clientId: selectedClient?.id,
              grossAmount: Number(matchedTxn.amount) || 0,
              merchantFee: Number(matchedTxn.additionalFee) || 0,
              clientPayout: comm.clientPayout,
              reserveHeld: comm.reserveAmount,
              ourCommission: comm.ourCommissionAmount,
              isPaid: 1,
              notes: matchedTxn.notes || null,
              payoutMethod: (matchedTxn as any)?.payoutMethodName || (selectedClient as any)?.payoutMethodName || null,
            });
          }
        }
      });

      if (totalDisbursedAmt > clientStats.totalPayoutBalance) {
        showAlert(
          `Cannot disburse $${totalDisbursedAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })}: Total of selected items exceeds available payout balance ($${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}).`
        );
        setIsProcessingBatch(false);
        return;
      }

      const updatedPaidIds = Array.from(new Set([...paidTxnIds, ...unpaidSelected]));
      setPaidTxnIds(updatedPaidIds);
      localStorage.setItem("erp_paid_payout_ids", JSON.stringify(updatedPaidIds));

      setPayoutRecords((prev) =>
        prev.map((p) =>
          unpaidSelected.includes(p.salesLogId)
            ? { ...p, isPaid: true, paidAt: new Date().toISOString().replace("T", " ").slice(0, 19) }
            : p
        )
      );

      await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batch: batchPayload }),
      });

      showAlert(
        `Cleared & disbursed ${unpaidSelected.length} payouts totaling $${totalDisbursedAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })} in MySQL!`
      );
      setSelectedRowIds([]);
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (e: any) {
      console.error("Batch disburse error:", e);
      showAlert(`Batch disburse error: ${e?.message || "Failed"}`);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  // Execute Batch Mark Unpaid
  const handleBatchMarkUnpaid = async () => {
    if (!selectedRowIds.length) return;
    setIsProcessingBatch(true);

    try {
      const paidSelected = selectedRowIds.filter((id) => paidTxnIds.includes(id));
      if (!paidSelected.length) return;

      const batchPayload = paidSelected.map((id) => ({
        salesLogId: id,
        clientId: selectedClient?.id,
        isPaid: 0,
      }));

      const updatedPaidIds = paidTxnIds.filter((id) => !paidSelected.includes(id));
      setPaidTxnIds(updatedPaidIds);
      localStorage.setItem("erp_paid_payout_ids", JSON.stringify(updatedPaidIds));

      setPayoutRecords((prev) =>
        prev.map((p) =>
          paidSelected.includes(p.salesLogId)
            ? { ...p, isPaid: false, paidAt: null }
            : p
        )
      );

      await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batch: batchPayload }),
      });

      showAlert(`Marked ${paidSelected.length} payouts as UNPAID in MySQL`);
      setSelectedRowIds([]);
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (e: any) {
      console.error("Batch mark unpaid error:", e);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  // Disburse Custom Payout Amount
  const handleCreateCustomPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(customPayoutAmount);
    if (isNaN(amt) || amt <= 0) {
      showAlert("Please enter a valid payout disbursement amount greater than $0.");
      return;
    }

    if (clientStats.totalPayoutBalance <= 0) {
      showAlert(
        `Cannot disburse payout: "${selectedClient?.name || "Client"}" does not have any available payout balance ($0.00).`
      );
      return;
    }

    if (amt > clientStats.totalPayoutBalance) {
      showAlert(
        `Cannot disburse $${amt.toLocaleString("en-US", { minimumFractionDigits: 2 })}: Amount exceeds "${selectedClient?.name || "Client"}"'s available payout balance of $${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}.`
      );
      return;
    }

    const uniqueSuffix = Math.floor(1000 + Math.random() * 9000);
    const dateFormatted = customPayoutDate.replace(/-/g, "");
    const salesLogId = `DISBURSE-${dateFormatted}-${uniqueSuffix}`;
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);

    const newRecord = {
      salesLogId,
      clientId: selectedClient?.id,
      grossAmount: amt,
      merchantFee: 0,
      clientPayout: amt,
      reserveHeld: 0,
      ourCommission: 0,
      isPaid: true,
      paidAt: nowStr,
      createdAt: nowStr,
      notes: customPayoutNotes || `Disbursed custom payout of $${amt.toFixed(2)}`,
      payoutMethod: customPayoutMethod,
    };

    try {
      await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salesLogId: newRecord.salesLogId,
          clientId: newRecord.clientId,
          grossAmount: newRecord.grossAmount,
          merchantFee: 0,
          clientPayout: newRecord.clientPayout,
          reserveHeld: 0,
          ourCommission: 0,
          isPaid: 1,
          notes: newRecord.notes,
          payoutMethod: newRecord.payoutMethod,
        }),
      });

      const updatedPaid = Array.from(new Set([...paidTxnIds, salesLogId]));
      setPaidTxnIds(updatedPaid);
      localStorage.setItem("erp_paid_payout_ids", JSON.stringify(updatedPaid));

      setPayoutRecords((prev) => [newRecord, ...prev]);

      showAlert(
        `Disbursed custom payout of $${amt.toLocaleString("en-US", { minimumFractionDigits: 2 })} to ${selectedClient.name} via ${customPayoutMethod}!`
      );
      setCustomPayoutModalOpen(false);
      setCustomPayoutAmount("");
      setCustomPayoutNotes("");
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (err: any) {
      console.error("Custom payout error:", err);
      showAlert(`Error recording custom payout: ${err?.message || "Failed"}`);
    }
  };

  // Delete Custom Payout
  const handleDeleteCustomPayout = async (salesLogId: string) => {
    if (!confirm(`Are you sure you want to delete custom payout "${salesLogId}"? This will restore the client's balance.`)) {
      return;
    }

    try {
      await fetch(`/api/payouts?salesLogId=${encodeURIComponent(salesLogId)}`, {
        method: "DELETE",
      });

      const updatedPaid = paidTxnIds.filter((id) => id !== salesLogId);
      setPaidTxnIds(updatedPaid);
      localStorage.setItem("erp_paid_payout_ids", JSON.stringify(updatedPaid));

      setPayoutRecords((prev) => prev.filter((p) => p.salesLogId !== salesLogId));
      setSelectedRowIds((prev) => prev.filter((id) => id !== salesLogId));

      showAlert(`Deleted custom payout "${salesLogId}" from MySQL`);
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (err) {
      console.error("Delete custom payout error:", err);
    }
  };

  const togglePaidStatus = (txnId: string) => {
    const isPaid = paidTxnIds.includes(txnId);
    const willBePaid = !isPaid;

    if (willBePaid) {
      if (clientStats.totalPayoutBalance <= 0) {
        showAlert(
          `Cannot disburse payout: "${selectedClient?.name || "Client"}" does not have any available payout balance ($0.00).`
        );
        return;
      }

      let requiredAmt = 0;
      if (txnId.startsWith("PREV-BAL-")) {
        requiredAmt = Number(selectedClient?.previousBalance) || 0;
      } else if (txnId.startsWith("DISBURSE-") || txnId.startsWith("CUSTOM-")) {
        const custom = clientCustomPayouts.find((c) => c.salesLogId === txnId);
        requiredAmt = Number(custom?.clientPayout) || 0;
      } else {
        const matchedTxn = salesLogs.find((t) => t.id === txnId);
        const comm = calculateCommissionAndPayout(matchedTxn, selectedClient);
        requiredAmt = comm.clientPayout;
      }

      if (requiredAmt > clientStats.totalPayoutBalance) {
        showAlert(
          `Cannot disburse $${requiredAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })}: Amount exceeds "${selectedClient?.name || "Client"}"'s available payout balance of $${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}.`
        );
        return;
      }
    }

    let updated: string[];
    if (isPaid) {
      updated = paidTxnIds.filter((id) => id !== txnId);
      showAlert(`Marked payout for "${txnId}" as UNPAID in MySQL`);
    } else {
      updated = [...paidTxnIds, txnId];
      showAlert(`Marked payout for "${txnId}" as PAID & DISBURSED in MySQL`);
    }
    setPaidTxnIds(updated);
    localStorage.setItem("erp_paid_payout_ids", JSON.stringify(updated));
    window.dispatchEvent(new Event("erp_mysql_synced"));

    if (txnId.startsWith("PREV-BAL-")) {
      const prevBalAmt = Number(selectedClient?.previousBalance) || 0;
      fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salesLogId: txnId,
          clientId: selectedClient?.id,
          grossAmount: prevBalAmt,
          merchantFee: 0,
          clientPayout: prevBalAmt,
          isPaid: willBePaid,
          notes: "Opening balance payout disbursement",
        }),
      }).catch((e) => console.error("MySQL payout record error:", e));
      return;
    }

    if (txnId.startsWith("DISBURSE-") || txnId.startsWith("CUSTOM-")) {
      const custom = clientCustomPayouts.find((c) => c.salesLogId === txnId);
      const customAmt = Number(custom?.clientPayout) || 0;
      fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salesLogId: txnId,
          clientId: selectedClient?.id,
          grossAmount: customAmt,
          merchantFee: 0,
          clientPayout: customAmt,
          isPaid: willBePaid,
          notes: custom?.notes,
          payoutMethod: custom?.payoutMethod,
        }),
      }).catch((e) => console.error("MySQL custom payout update error:", e));

      setPayoutRecords((prev) =>
        prev.map((p) => (p.salesLogId === txnId ? { ...p, isPaid: willBePaid } : p))
      );
      return;
    }

    const matchedTxn = salesLogs.find((t) => t.id === txnId);
    const grossAmt = Number(matchedTxn?.amount) || 0;
    const feeAmt = Number(matchedTxn?.additionalFee) || 0;
    const comm = calculateCommissionAndPayout(matchedTxn, selectedClient);

    fetch("/api/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        salesLogId: txnId,
        clientId: selectedClient?.id,
        grossAmount: grossAmt,
        merchantFee: feeAmt,
        clientPayout: comm.clientPayout,
        reserveHeld: comm.reserveAmount,
        ourCommission: comm.ourCommissionAmount,
        isPaid: willBePaid,
        notes: matchedTxn?.notes || null,
        payoutMethod: (matchedTxn as any)?.payoutMethodName || (selectedClient as any)?.payoutMethodName || null,
      }),
    }).catch((e) => console.error("MySQL payout record error:", e));
  };

  const handleConfirmRefund = () => {
    if (!refundingItem) return;
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const updatedNotes = refundNotes
      ? `${refundingItem.notes ? refundingItem.notes + " | " : ""}Refund: ${refundNotes}`
      : refundingItem.notes || "Refunded per client policy";

    const updatedTxn: SalesLog = {
      ...refundingItem,
      status: "Refunded",
      notes: updatedNotes,
      updatedAt: nowStr,
    };

    setSalesLogs((prev) =>
      prev.map((item) => (item.id === refundingItem.id ? updatedTxn : item))
    );

    fetch("/api/sales-log", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedTxn),
    }).catch((e) => console.error("MySQL PUT error:", e));

    const comm = calculateCommissionAndPayout(refundingItem, selectedClient);
    showAlert(`Voucher "${refundingItem.voucherNumber || refundingItem.id}" marked REFUNDED (${comm.refundCalculation.methodName})`);
    setRefundingItem(null);
    setRefundNotes("Customer requested refund / settlement reversal");
    window.dispatchEvent(new Event("erp_mysql_synced"));
  };

  const handleRevertRefund = (txn: SalesLog) => {
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const updatedTxn: SalesLog = {
      ...txn,
      status: "Captured",
      updatedAt: nowStr,
    };

    setSalesLogs((prev) =>
      prev.map((item) => (item.id === txn.id ? updatedTxn : item))
    );

    fetch("/api/sales-log", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedTxn),
    }).catch((e) => console.error("MySQL PUT error:", e));

    showAlert(`Restored "${txn.voucherNumber || txn.id}" status to CAPTURED`);
    setRefundingItem(null);
    window.dispatchEvent(new Event("erp_mysql_synced"));
  };

  const handleProcessRefund = async (txn: SalesLog, alertFee: number) => {
    const isPaid = paidTxnIds.includes(txn.id);
    const confirmMsg = isPaid
      ? `Confirm REFUND on PAID transaction "${txn.voucherNumber || txn.id}"?\n\nSince payout was already disbursed to client, exactly $${alertFee.toFixed(2)} Alert Fee will be cut from ${selectedClient?.name || "client"}'s balance.`
      : `Confirm REFUND for "${txn.voucherNumber || txn.id}" with $${alertFee.toFixed(2)} Alert Fee?`;

    if (!confirm(confirmMsg)) {
      return;
    }

    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const updatedNotes = `${txn.notes ? txn.notes + " | " : ""}Refunded ($${alertFee.toFixed(2)} Alert Fee ${isPaid ? "cut on paid txn" : ""})`;

    const updatedTxn: SalesLog = {
      ...txn,
      status: "Refunded",
      notificationCharges: alertFee,
      notes: updatedNotes,
      updatedAt: nowStr,
    };

    setSalesLogs((prev) =>
      prev.map((item) => (item.id === txn.id ? updatedTxn : item))
    );

    try {
      await fetch("/api/sales-log", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTxn),
      });
      if (isPaid) {
        showAlert(`Voucher "${txn.voucherNumber || txn.id}" marked REFUNDED on paid payout. Exactly $${alertFee.toFixed(2)} Alert Fee cut from client balance!`);
      } else {
        const comm = calculateCommissionAndPayout(txn, selectedClient, alertFee);
        showAlert(`Voucher "${txn.voucherNumber || txn.id}" marked REFUNDED ($${alertFee.toFixed(2)} Alert Fee) — Policy debit: -$${comm.refundCalculation.totalClientDeduction.toFixed(2)}`);
      }
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (e) {
      console.error("MySQL PUT error:", e);
      showAlert("Failed to update refund in MySQL");
    }
  };

  const handleProcessChargeback = async (txn: SalesLog, alertFee: number) => {
    const totalChargebackFee = alertFee + 50; // $50 additionally applies mandatory
    const isPaid = paidTxnIds.includes(txn.id);
    const confirmMsg = isPaid
      ? `Confirm CHARGEBACK on PAID transaction "${txn.voucherNumber || txn.id}"?\n\n• Alert Fee: $${alertFee.toFixed(2)}\n• Mandatory Chargeback Fee: $50.00\n• Total Fee Cut: $${totalChargebackFee.toFixed(2)}\n\nThis amount will be deducted from ${selectedClient?.name || "client"}'s payout balance.`
      : `Confirm CHARGEBACK for "${txn.voucherNumber || txn.id}"?\n\n• Alert Fee: $${alertFee.toFixed(2)}\n• Mandatory Chargeback Fee: $50.00\n• Total Fee Applied to Policy Debit: $${totalChargebackFee.toFixed(2)}`;

    if (!confirm(confirmMsg)) {
      return;
    }

    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const updatedNotes = `${txn.notes ? txn.notes + " | " : ""}Chargeback recorded ($${alertFee.toFixed(2)} Alert Fee + $50 Mandatory Fee = $${totalChargebackFee.toFixed(2)} total fee ${isPaid ? "cut on paid txn" : ""})`;

    const updatedTxn: SalesLog = {
      ...txn,
      status: "Chargeback",
      notificationCharges: totalChargebackFee,
      notes: updatedNotes,
      updatedAt: nowStr,
    };

    setSalesLogs((prev) =>
      prev.map((item) => (item.id === txn.id ? updatedTxn : item))
    );

    try {
      await fetch("/api/sales-log", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTxn),
      });
      if (isPaid) {
        showAlert(`Voucher "${txn.voucherNumber || txn.id}" marked CHARGEBACK on paid payout. Exactly $${totalChargebackFee.toFixed(2)} ($${alertFee.toFixed(2)} Alert Fee + $50 Mandatory Fee) cut from client balance!`);
      } else {
        const comm = calculateCommissionAndPayout(txn, selectedClient, totalChargebackFee);
        showAlert(`Voucher "${txn.voucherNumber || txn.id}" marked CHARGEBACK ($${totalChargebackFee.toFixed(2)} total fee with +$50 mandatory) — Policy debit: -$${comm.refundCalculation.totalClientDeduction.toFixed(2)}`);
      }
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (e) {
      console.error("MySQL PUT error:", e);
      showAlert("Failed to update chargeback in MySQL");
    }
  };

  const handleRevertToCaptured = async (txn: SalesLog) => {
    if (!confirm(`Restore transaction "${txn.voucherNumber || txn.id}" back to active CAPTURED status?`)) {
      return;
    }
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const updatedTxn: SalesLog = {
      ...txn,
      status: "Captured",
      notificationCharges: 0,
      updatedAt: nowStr,
    };

    setSalesLogs((prev) =>
      prev.map((item) => (item.id === txn.id ? updatedTxn : item))
    );

    try {
      await fetch("/api/sales-log", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTxn),
      });
      showAlert(`Restored "${txn.voucherNumber || txn.id}" status to CAPTURED`);
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (e) {
      console.error("MySQL PUT error:", e);
      showAlert("Failed to restore status in MySQL");
    }
  };

  const handleToggleRelease = async (txn: SalesLog) => {
    const isCurrentlyReleased = txn.releaseStatus === "Released";
    const newStatus = isCurrentlyReleased ? "Unreleased" : "Released";

    const updatedTxn: SalesLog = {
      ...txn,
      releaseStatus: newStatus,
      updatedAt: new Date().toISOString().replace("T", " ").slice(0, 19),
    };

    setSalesLogs((prev) =>
      prev.map((item) => (item.id === txn.id ? updatedTxn : item))
    );

    try {
      const res = await fetch("/api/sales-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: txn.id, releaseStatus: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        if (newStatus === "Released") {
          showAlert(`Transaction "${txn.voucherNumber || txn.id}" released! It is now posted to the Client Ledger.`);
        } else {
          showAlert(`Transaction "${txn.voucherNumber || txn.id}" unreleased (removed from Client Ledger).`);
        }
        window.dispatchEvent(new Event("erp_mysql_synced"));
      } else {
        showAlert(`Failed to update release status: ${data.error || "Server error"}`);
        loadPayoutsFromMysql();
      }
    } catch (e) {
      console.error("Failed to update release status:", e);
      showAlert("Network error updating release status");
      loadPayoutsFromMysql();
    }
  };

  const handleBatchRelease = async () => {
    const unreleasedTxnIds = selectedRowIds.filter((id) => {
      const t = clientTxns.find((x) => x.id === id);
      return t && t.direction !== "Sent" && t.releaseStatus !== "Released";
    });

    if (unreleasedTxnIds.length === 0) return;

    setIsProcessingBatch(true);
    setSalesLogs((prev) =>
      prev.map((log) =>
        unreleasedTxnIds.includes(log.id) ? { ...log, releaseStatus: "Released" } : log
      )
    );

    try {
      await Promise.all(
        unreleasedTxnIds.map((id) =>
          fetch("/api/sales-log", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, releaseStatus: "Released" }),
          })
        )
      );
      showAlert(`Released ${unreleasedTxnIds.length} transaction(s) to Client Ledger!`);
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (e) {
      console.error("Batch release error:", e);
      showAlert("Error during batch release");
      loadPayoutsFromMysql();
    } finally {
      setIsProcessingBatch(false);
    }
  };

  const exportCSV = () => {
    const headers = [
      "TXN ID",
      "Voucher #",
      "Date",
      "Gross Amount",
      "Merchant Fee",
      "Net Receivable",
      "Revenue",
      ...(isTwoParty ? ["Third Party Commission"] : []),
      "Client Payout",
      "Reserve Held",
      "Payout Status",
      "Release Status",
    ];

    const prevBalId = `PREV-BAL-${selectedClient?.id}`;
    const isPrevPaid = paidTxnIds.includes(prevBalId);
    const prevAmt = Number(selectedClient?.previousBalance) || 0;

    const rows: (string | number)[][] = [];

    if (prevAmt !== 0) {
      rows.push([
        `"${prevBalId}"`,
        `"OPENING-BAL"`,
        `"${selectedClient?.createdAt ? selectedClient.createdAt.slice(0, 10) : "Opening"}"`,
        prevAmt,
        0,
        Math.max(0, prevAmt).toFixed(2),
        Math.max(0, -prevAmt).toFixed(2),
        ...(isTwoParty ? ["0.00"] : []),
        Math.max(0, prevAmt).toFixed(2),
        "0.00",
        isPrevPaid ? "PAID" : "NOT_PAID",
        `"Carried Forward"`,
      ]);
    }

    filteredTxns.forEach((t) => {
      const comm = calculateCommissionAndPayout(t, selectedClient);
      const isPaid = paidTxnIds.includes(t.id);
      const netReceivable = Math.max(0, Number(t.amount || 0) - Number(t.additionalFee || 0));
      rows.push([
        `"${t.id}"`,
        `"${t.voucherNumber || ""}"`,
        `"${t.transactionDate}"`,
        t.amount,
        t.additionalFee,
        netReceivable.toFixed(2),
        comm.ourCommissionAmount.toFixed(2),
        ...(isTwoParty ? [comm.thirdPartyCommissionAmount.toFixed(2)] : []),
        comm.clientPayout.toFixed(2),
        comm.reserveAmount.toFixed(2),
        isPaid ? "PAID" : "NOT_PAID",
        `"${t.releaseStatus === "Released" ? "Released" : "Unreleased"}"`,
      ]);
    });

    filteredCustomPayouts.forEach((c) => {
      rows.push([
        `"${c.salesLogId}"`,
        `"CUSTOM-PAYOUT"`,
        `"${c.paidAt ? c.paidAt.slice(0, 10) : c.createdAt ? c.createdAt.slice(0, 10) : "Today"}"`,
        c.grossAmount,
        0,
        c.grossAmount.toFixed(2),
        "0.00",
        ...(isTwoParty ? ["0.00"] : []),
        `-${c.clientPayout.toFixed(2)}`,
        "0.00",
        c.isPaid ? "PAID" : "NOT_PAID",
        `"Custom (${c.payoutMethod || "Direct"} - ${c.notes || ""})"`,
      ]);
    });
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `CoreERP_Payouts_${selectedClient?.name.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!mounted) return null;

  if (!canView("MAIN_ACCOUNTS")) {
    return (
      <div className="bg-canvas border border-ink-border rounded-xl p-10 max-w-lg mx-auto text-center shadow-sm my-12">
        <div className="w-12 h-12 rounded-xl bg-canvas-subtle text-ink-muted flex items-center justify-center mx-auto mb-3 border border-ink-border">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-ink uppercase tracking-wider">Access Restricted</h3>
        <p className="text-xs text-ink-muted mt-1">
          Your role is not authorized to inspect client payout and settlement ledgers.
        </p>
      </div>
    );
  }

  const methodObj = selectedClient
    ? CALCULATION_METHODS[selectedClient.refundMethod as keyof typeof CALCULATION_METHODS] ||
      CALCULATION_METHODS.METHOD_1
    : CALCULATION_METHODS.METHOD_1;

  return (
    <div className="space-y-6">
      {alertNotice && (
        <div className="fixed top-6 right-8 z-50 bg-ink text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center space-x-2 text-xs font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-brand" />
          <span>{alertNotice}</span>
        </div>
      )}

      {/* Header & Client Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink-border">
        <div>
          <div className="flex items-center space-x-2">
            <Banknote className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Payouts & Settlements</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Client settlement ledger, reserve retention balances, and merchant disbursement clearance.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-ink-muted whitespace-nowrap">
              Client Account:
            </span>
            <div className="w-64">
              <ClientSearchSelector
                clients={clients}
                selectedClientId={selectedClientId}
                onSelect={(client) => {
                  if (client) setSelectedClientId(client.id);
                }}
                allowClear={false}
                placeholder="-- Search Client --"
              />
            </div>
          </div>
          <button
            onClick={exportCSV}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setMonthlyLedgerOpen(true)}
            className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-ink-border bg-canvas text-ink hover:bg-canvas-subtle transition shadow-xs cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5 text-brand" />
            <span>Monthly Ledger</span>
          </button>
          {canEdit("MAIN_ACCOUNTS") && (
            <button
              onClick={() => {
                if (clientStats.totalPayoutBalance <= 0) {
                  showAlert(`Cannot disburse payout: "${selectedClient?.name || "Client"}" does not have any available payout balance ($0.00).`);
                  return;
                }
                setCustomPayoutAmount(clientStats.totalPayoutBalance > 0 ? clientStats.totalPayoutBalance.toFixed(2) : "");
                setCustomPayoutModalOpen(true);
              }}
              disabled={clientStats.totalPayoutBalance <= 0}
              title={
                clientStats.totalPayoutBalance <= 0
                  ? "Client has no available payout balance ($0.00)"
                  : "Payout any amount to client"
              }
              className={`inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-xs ${
                clientStats.totalPayoutBalance <= 0
                  ? "bg-canvas-subtle border border-ink-border text-ink-muted/50 cursor-not-allowed opacity-60"
                  : "bg-brand text-white hover:bg-brand-hover cursor-pointer"
              }`}
            >
              <Banknote className="w-3.5 h-3.5" />
              <span>Payout Any Amount</span>
            </button>
          )}
        </div>
      </div>

      {/* Selected Client Overview Card */}
      {selectedClient && (
        <div className="bg-canvas border border-ink-border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ink-border">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base font-bold text-ink">{selectedClient.name}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-canvas-subtle border border-ink-border text-ink-muted">
                  {selectedClient.clientCode}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    selectedClient.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                  }`}
                >
                  {selectedClient.status}
                </span>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Contact: {selectedClient.phone} • {selectedClient.email} • Processor:{" "}
                <strong className="text-ink">{selectedClient.paymentProcessorName}</strong>
              </p>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <button
                onClick={() => setMonthlyLedgerOpen(true)}
                className="inline-flex items-center space-x-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md bg-brand/10 text-brand border border-brand/20 hover:bg-brand/20 transition cursor-pointer"
              >
                <BookOpen className="w-3 h-3" />
                <span>View Monthly Ledger</span>
              </button>
              <div className="flex items-center space-x-1.5">
                <span className="text-ink-muted">Refund Rule:</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${methodObj.badgeColor}`}>
                  {methodObj.badge}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-canvas-subtle p-3 rounded-lg border border-ink-border">
              <span className="text-[10px] text-ink-muted block uppercase tracking-wider font-semibold">
                Agreed Commission
              </span>
              <span className="text-sm font-mono font-bold text-ink">{selectedClient.commissionPercent}</span>
            </div>
            <div className="bg-canvas-subtle p-3 rounded-lg border border-ink-border">
              <span className="text-[10px] text-ink-muted block uppercase tracking-wider font-semibold">
                Security Reserve Rate
              </span>
              <span className="text-sm font-mono font-bold text-ink">{selectedClient.reservePercent}</span>
            </div>
            <div className="bg-canvas-subtle p-3 rounded-lg border border-ink-border">
              <span className="text-[10px] text-ink-muted block uppercase tracking-wider font-semibold">
                Security Deposit Held
              </span>
              <span className="text-sm font-mono font-bold text-ink">
                ${selectedClient.securityDeposit?.toLocaleString()}
              </span>
            </div>
            <div className="bg-canvas-subtle p-3 rounded-lg border border-ink-border">
              <span className="text-[10px] text-ink-muted block uppercase tracking-wider font-semibold">
                Closing Balance
              </span>
              <span className="text-sm font-mono font-bold text-brand">
                {selectedClient.previousBalance !== undefined && selectedClient.previousBalance !== 0
                  ? `$${Number(selectedClient.previousBalance).toLocaleString("en-US", { minimumFractionDigits: 2 })}`
                  : "$0.00"}
              </span>
            </div>
            <div className="bg-canvas-subtle p-3 rounded-lg border border-ink-border">
              <span className="text-[10px] text-ink-muted block uppercase tracking-wider font-semibold">
                Fee Absorption
              </span>
              <span className="text-xs font-bold text-ink">
                {selectedClient.feesBear === "Yes" ? "Client Bears Fees" : "Company Absorbs"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Closing Balance Alert Banner */}
              {selectedClient && Number(selectedClient.previousBalance) !== 0 ? (
        <div className={`border rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-medium shadow-xs transition ${
          clientStats.isPrevPaid
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-brand-light border-brand/20 text-brand"
        }`}>
          <div className="flex items-center space-x-2">
            <Banknote className="w-4 h-4 shrink-0" />
            <span>
              <strong>Opening Balance Active:</strong> An amount of <strong>${Number(selectedClient.previousBalance).toLocaleString("en-US", { minimumFractionDigits: 2 })}</strong> has been carried forward. Positive values are payable credits; negative values are debits that reduce the available payout.
              {clientStats.isPrevPaid && (
                <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-200 text-emerald-900 border border-emerald-300">
                  DISBURSED & PAID
                </span>
              )}
            </span>
          </div>
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 text-white ${
            clientStats.isPrevPaid ? "bg-emerald-600" : "bg-brand"
          }`}>
            {clientStats.isPrevPaid ? "Status: Disbursed" : `Total Payable: $${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
          </span>
        </div>
      ) : null}

      {/* KPI Stats */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isTwoParty ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-4`}>
        {/* Total Gross Received */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
              Client Total Received
            </span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black font-mono text-ink">
            ${clientStats.totalReceived.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-ink-muted">Total gross volume collected</p>
        </div>

        {/* Client Payout Balance */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                Client Payout Balance
              </span>
              <Banknote className="w-4 h-4 text-brand" />
            </div>
            <div className="text-xl font-black font-mono text-brand">
              ${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            {clientStats.customPayoutsDisbursed > 0 && (
              <div className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-blue-50 text-blue-800 border-blue-200">
                Custom payouts disbursed: -${clientStats.customPayoutsDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </div>
            )}
            {clientStats.unreleasedCount > 0 && (
              <div className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-200">
                Unreleased: ${clientStats.unreleasedPayouts.toLocaleString("en-US", { minimumFractionDigits: 2 })} ({clientStats.unreleasedCount} pending release)
              </div>
            )}
            {clientStats.totalRefundDebits > 0 && (
              <div className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-purple-50 text-purple-700 border-purple-200">
                Includes -${clientStats.totalRefundDebits.toLocaleString("en-US", { minimumFractionDigits: 2 })} refund / alert fee clawback ({clientStats.refundedCount} reversed)
              </div>
            )}
              {clientStats.previousBalance !== 0 ? (
              <div className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                clientStats.isPrevPaid
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}>
                {clientStats.isPrevPaid ? (
                  <>Opening Balance: <strong>${clientStats.previousBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })} (Paid)</strong> | Sales: ${clientStats.pendingPayouts.toLocaleString("en-US", { minimumFractionDigits: 2 })}</>
                ) : (
                  <>Includes Opening Balance: <strong>${clientStats.previousBalance > 0 ? "+" : ""}${clientStats.previousBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</strong> (Unsettled Sales: ${clientStats.pendingPayouts.toLocaleString("en-US", { minimumFractionDigits: 2 })})</>
                )}
              </div>
            ) : (
              <p className="text-[10px] text-ink-muted">Net unsettled balance ready for transfer</p>
            )}
          </div>
          {canEdit("MAIN_ACCOUNTS") && (
            <button
              onClick={() => {
                if (clientStats.totalPayoutBalance <= 0) {
                  showAlert(`Cannot disburse payout: "${selectedClient?.name || "Client"}" does not have any available payout balance ($0.00).`);
                  return;
                }
                setCustomPayoutAmount(clientStats.totalPayoutBalance > 0 ? clientStats.totalPayoutBalance.toFixed(2) : "");
                setCustomPayoutModalOpen(true);
              }}
              disabled={clientStats.totalPayoutBalance <= 0}
              title={
                clientStats.totalPayoutBalance <= 0
                  ? "Client has no available payout balance ($0.00)"
                  : "Payout any amount to client"
              }
              className={`w-full mt-2 text-xs font-bold py-1.5 px-3 rounded-lg flex items-center justify-center space-x-1.5 transition ${
                clientStats.totalPayoutBalance <= 0
                  ? "bg-canvas-subtle border border-ink-border text-ink-muted/50 cursor-not-allowed opacity-60"
                  : "bg-brand text-white hover:bg-brand-hover shadow-xs cursor-pointer"
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Payout Any Amount</span>
            </button>
          )}
        </div>

        {/* Security Reserve Held */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
              Security Reserve Held
            </span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black font-mono text-amber-700">
            ${clientStats.totalReserves.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-ink-muted">Per transaction reserve held</p>
        </div>

        {/* Revenue (Our Platform Commission) */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
              Revenue
            </span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-black font-mono text-purple-700">
            ${clientStats.ourProfit.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-ink-muted">
            Our platform commission ({selectedClient?.commissionPercent || "0%"})
          </p>
        </div>

        {/* Third Party Commission (Active only if Two-Party) */}
        {isTwoParty && (
          <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                Third Party Commission
              </span>
              <Percent className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-black font-mono text-indigo-700">
              ${clientStats.totalThirdPartyCommission.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[10px] text-ink-muted">
              {selectedClient?.thirdPartyCommissionPercent || "0%"} • {selectedClient?.thirdPartyName || "Agent"}
            </p>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-canvas p-3 rounded-xl border border-ink-border shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search within client transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          >
            <option value="ALL">All Transactions</option>
            <option value="RELEASED">Released (In Ledger)</option>
            <option value="UNRELEASED">Unreleased (Pending)</option>
            <option value="Captured">Captured</option>
            <option value="Pending">Pending</option>
            <option value="Hold">On Hold</option>
            <option value="Refunded">Refunded</option>
            <option value="Chargeback">Chargeback</option>
          </select>
          {(search || statusFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
              }}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Multi-Select Payout Action Bar */}
      {selectedRowIds.length > 0 && (
        <div className="bg-brand/10 border-2 border-brand/30 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center space-x-3">
            <span className="bg-brand text-white text-xs font-black px-2.5 py-1 rounded-md">
              {selectedRowIds.length} Selected
            </span>
            <div className="text-xs">
              <span className="font-medium text-ink-muted">Total Selected Payout: </span>
              <strong className="text-brand font-mono text-sm ml-1">
                ${selectedRowsSummary.totalUnpaidPayout.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </strong>
              {selectedRowsSummary.unpaidCount > 0 && (
                <span className="text-[11px] text-ink-muted ml-2">
                  ({selectedRowsSummary.unpaidCount} unpaid ready for clearance)
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {canEdit("MAIN_ACCOUNTS") && selectedRowsSummary.unreleasedCount > 0 && (
              <button
                onClick={handleBatchRelease}
                disabled={isProcessingBatch}
                className="inline-flex items-center space-x-1.5 text-xs font-bold px-3.5 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-xs cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Release to Ledger ({selectedRowsSummary.unreleasedCount})</span>
              </button>
            )}
            {canEdit("MAIN_ACCOUNTS") && selectedRowsSummary.unpaidCount > 0 && (
              <button
                onClick={handleBatchDisburse}
                disabled={isProcessingBatch || clientStats.totalPayoutBalance <= 0}
                title={
                  clientStats.totalPayoutBalance <= 0
                    ? "Client has no available payout balance ($0.00)"
                    : "Disburse selected payouts"
                }
                className={`inline-flex items-center space-x-1.5 text-xs font-bold px-4 py-2 rounded-lg transition shadow-xs ${
                  clientStats.totalPayoutBalance <= 0
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300"
                    : "bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Disburse Selected ({selectedRowsSummary.unpaidCount}) — ${selectedRowsSummary.totalUnpaidPayout.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </button>
            )}
            {canEdit("MAIN_ACCOUNTS") && selectedRowsSummary.paidCount > 0 && (
              <button
                onClick={handleBatchMarkUnpaid}
                disabled={isProcessingBatch}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink hover:bg-canvas-subtle transition shadow-xs cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Mark Unpaid ({selectedRowsSummary.paidCount})</span>
              </button>
            )}
            <button
              onClick={() => setSelectedRowIds([])}
              className="text-ink-muted hover:text-ink text-xs font-semibold px-2 py-1 transition cursor-pointer"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Info notice if transactions are pending deposit */}
      {pendingDepositCount > 0 && (
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 shadow-xs">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse"></span>
            <span>
              <strong>{pendingDepositCount} transaction(s)</strong> for {selectedClient?.name || "this client"} are currently <strong>unselected / on hold</strong> in Sales Log and will appear here once marked as <strong>&quot;Deposited&quot;</strong>.
            </span>
          </div>
          <Link
            href="/sales-log"
            className="text-[11px] font-bold text-amber-800 underline hover:text-amber-950 shrink-0 ml-auto"
          >
            Manage in Sales Log →
          </Link>
        </div>
      )}

      {/* Transactions Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full min-w-[1360px] text-left text-xs whitespace-nowrap">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-3 w-10 text-center whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={isAllVisibleSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isSomeVisibleSelected;
                    }}
                    onChange={toggleSelectAllVisible}
                    className="rounded border-ink-border text-brand focus:ring-brand w-4 h-4 cursor-pointer"
                    title="Select / Deselect all visible"
                  />
                </th>
                <th className="py-3 px-4 whitespace-nowrap">TXN / Voucher</th>
                <th className="py-3 px-4 whitespace-nowrap">Date</th>
                <th className="py-3 px-4 whitespace-nowrap">Gross Amount</th>
                <th className="py-3 px-4 whitespace-nowrap">Merchant Fee</th>
                <th className="py-3 px-4 whitespace-nowrap">Net Receivable</th>
                <th className="py-3 px-4 whitespace-nowrap">Revenue</th>
                {isTwoParty && (
                  <th className="py-3 px-4 whitespace-nowrap text-indigo-700">Third Party Commission</th>
                )}
                <th className="py-3 px-4 whitespace-nowrap">Net Payout</th>
                <th className="py-3 px-4 whitespace-nowrap">Reserve</th>
                <th className="py-3 px-4 whitespace-nowrap">Payout Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Release</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Disbursement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {/* Opening Balance Row for Payout */}
              {selectedClient && Number(selectedClient.previousBalance) !== 0 && (() => {
                const prevBalId = `PREV-BAL-${selectedClient.id}`;
                const isPaid = paidTxnIds.includes(prevBalId);
                const prevAmt = Number(selectedClient.previousBalance) || 0;

                const q = search.toLowerCase();
                const matchesSearch = !q || "closing previous opening balance carried forward".includes(q) || prevBalId.toLowerCase().includes(q);
                if (!matchesSearch) return null;

                const isRowSelected = selectedRowIds.includes(prevBalId);

                return (
                  <tr key={prevBalId} className={`transition border-b-2 border-blue-200/60 ${isRowSelected ? "bg-blue-100/70" : "bg-blue-50/40 hover:bg-blue-50/70"}`}>
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={isRowSelected}
                        onChange={() => toggleSelectRow(prevBalId)}
                        className="rounded border-ink-border text-brand focus:ring-brand w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 text-blue-800 border border-blue-200 whitespace-nowrap">
                          OPENING-BAL
                        </span>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 whitespace-nowrap">
                          Opening Balance
                        </span>
                      </div>
                      <div className="text-[10px] text-ink-muted mt-1 font-medium whitespace-nowrap">
                        Opening balance carried forward
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {selectedClient.createdAt ? selectedClient.createdAt.slice(0, 10) : "Opening"}
                    </td>
                    <td className={`py-3.5 px-4 font-mono font-bold whitespace-nowrap ${prevAmt < 0 ? "text-rose-700" : "text-ink"}`}>
                      ${prevAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 whitespace-nowrap">
                      ${Math.max(0, prevAmt).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    {isTwoParty && (
                      <td className="py-3.5 px-4 font-mono text-ink-muted whitespace-nowrap">
                        $0.00
                      </td>
                    )}
                    <td className={`py-3.5 px-4 font-mono font-bold text-sm whitespace-nowrap ${prevAmt < 0 ? "text-rose-700" : "text-brand"}`}>
                      ${Math.max(0, prevAmt).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                      {prevAmt < 0 ? "DEBIT" : isPaid ? "PAID" : "NOT_PAID"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                        {prevAmt < 0 ? "Opening Debit" : "Carried Forward"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {canEdit("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => togglePaidStatus(prevBalId)}
                          disabled={!isPaid && (prevAmt <= 0 || clientStats.totalPayoutBalance <= 0)}
                          className={`text-[11px] font-bold px-3 py-1 rounded-lg border transition whitespace-nowrap ${
                            isPaid
                              ? "bg-canvas-subtle border-ink-border text-ink hover:bg-canvas"
                            : prevAmt <= 0 || clientStats.totalPayoutBalance <= 0
                              ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60"
                              : "bg-brand text-white border-brand hover:bg-brand-hover shadow-xs cursor-pointer"
                          }`}
                        >
                          {isPaid ? "Mark Unpaid" : "Disburse Payout"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })()}

              {/* Custom Payout Disbursements */}
              {filteredCustomPayouts.map((cp) => {
                const isPaid = paidTxnIds.includes(cp.salesLogId);
                const isRowSelected = selectedRowIds.includes(cp.salesLogId);

                return (
                  <tr
                    key={cp.salesLogId}
                    className={`transition border-b border-purple-100 ${
                      isRowSelected ? "bg-purple-100/70" : "bg-purple-50/25 hover:bg-purple-50/60"
                    }`}
                  >
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={isRowSelected}
                        onChange={() => toggleSelectRow(cp.salesLogId)}
                        className="rounded border-ink-border text-brand focus:ring-brand w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-ink whitespace-nowrap">{cp.salesLogId}</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 whitespace-nowrap">
                          Custom Disburse
                        </span>
                      </div>
                      <div
                        className="text-[10px] text-ink-muted truncate max-w-[240px] mt-0.5 whitespace-nowrap"
                        title={cp.notes || "Custom client payout"}
                      >
                        {cp.payoutMethod ? `${cp.payoutMethod} • ` : ""}
                        {cp.notes || "Custom client payout"}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {cp.paidAt ? cp.paidAt.slice(0, 10) : cp.createdAt ? cp.createdAt.slice(0, 10) : "Today"}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-ink whitespace-nowrap">
                      ${Number(cp.grossAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700 whitespace-nowrap">
                      ${Number(cp.grossAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    {isTwoParty && (
                      <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                        $0.00
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono font-bold text-purple-700 text-sm whitespace-nowrap">
                      -${Number(cp.clientPayout || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      <span className="block text-[9px] text-purple-600 font-sans font-normal whitespace-nowrap">Disbursed</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {isPaid ? "PAID" : "NOT_PAID"}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
                        Disbursed
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5 whitespace-nowrap">
                        {canEdit("MAIN_ACCOUNTS") && (
                          <>
                            <button
                              onClick={() => togglePaidStatus(cp.salesLogId)}
                              disabled={!isPaid && clientStats.totalPayoutBalance <= 0}
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition whitespace-nowrap ${
                                isPaid
                                  ? "bg-canvas-subtle border-ink-border text-ink hover:bg-canvas"
                                  : clientStats.totalPayoutBalance <= 0
                                  ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60"
                                  : "bg-brand text-white border-brand hover:bg-brand-hover shadow-xs cursor-pointer"
                              }`}
                            >
                              {isPaid ? "Mark Unpaid" : "Disburse"}
                            </button>
                            <button
                              onClick={() => handleDeleteCustomPayout(cp.salesLogId)}
                              className="p-1 rounded-lg text-ink-muted hover:text-red-600 hover:bg-red-50 transition"
                              title="Delete Custom Disbursement"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Client Outbound Disbursements */}
              {filteredOutboundTxns.map((ot) => {
                const isRowSelected = selectedRowIds.includes(ot.id);

                return (
                  <tr
                    key={ot.id}
                    className={`transition border-b border-fuchsia-100 ${
                      isRowSelected ? "bg-fuchsia-100/70" : "bg-fuchsia-50/25 hover:bg-fuchsia-50/60"
                    }`}
                  >
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={isRowSelected}
                        onChange={() => toggleSelectRow(ot.id)}
                        className="rounded border-ink-border text-brand focus:ring-brand w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-ink whitespace-nowrap">{ot.voucherNumber || ot.id}</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200 whitespace-nowrap">
                          Outbound Sent
                        </span>
                      </div>
                      <div
                        className="text-[10px] text-ink-muted truncate max-w-[240px] mt-0.5 whitespace-nowrap"
                        title={ot.notes || "Outbound client disbursement"}
                      >
                        {ot.payoutMethodName || ot.paymentMethodName ? `${ot.payoutMethodName || ot.paymentMethodName} • ` : ""}
                        {ot.customerName ? `To: ${ot.customerName} • ` : ""}
                        {ot.notes || "Outbound disbursement"}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {ot.transactionDate}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-ink whitespace-nowrap">
                      ${Number(ot.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700 whitespace-nowrap">
                      ${Number(ot.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    {isTwoParty && (
                      <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                        $0.00
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono font-bold text-fuchsia-700 text-sm whitespace-nowrap">
                      -${Number(ot.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      <span className="block text-[9px] text-fuchsia-600 font-sans font-normal whitespace-nowrap">Disbursed</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                      $0.00
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                        PAID
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200 whitespace-nowrap">
                        {ot.payoutMethodName || ot.paymentMethodName || "Direct Wire"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span className="text-[11px] font-bold text-ink-muted px-2 py-1 bg-canvas-subtle rounded border border-ink-border">
                        Sent / Cleared
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filteredTxns.length === 0 && (!selectedClient || !Number(selectedClient.previousBalance)) && filteredCustomPayouts.length === 0 && filteredOutboundTxns.length === 0 ? (
                <tr>
                  <td colSpan={isTwoParty ? 13 : 12} className="py-8 text-center text-ink-muted text-xs">
                    No transactions found for this customer matching the filters.
                  </td>
                </tr>
              ) : (
                filteredTxns.map((txn) => {
                  const notifCharge = getNotificationCharge(txn);
                  const isReversed = txn.status === "Refunded" || txn.status === "Chargeback";
                  const appliedFee = typeof txn.notificationCharges === "number" && txn.notificationCharges > 0
                    ? txn.notificationCharges
                    : (txn.status === "Chargeback" ? notifCharge + 50 : notifCharge);
                  const comm = calculateCommissionAndPayout(txn, selectedClient, appliedFee);
                  const isPaid = paidTxnIds.includes(txn.id);
                  const isRowSelected = selectedRowIds.includes(txn.id);
                  const isExpanded = expandedTxnIds.includes(txn.id);

                  return (
                    <React.Fragment key={txn.id}>
                      <tr
                        onClick={() => toggleExpandRow(txn.id)}
                        className={`transition cursor-pointer ${
                          isExpanded
                            ? "bg-brand/5 border-l-4 border-l-brand"
                            : isRowSelected
                            ? "bg-brand/5 dark:bg-brand/10 hover:bg-canvas-subtle/80"
                            : "hover:bg-canvas-subtle/60"
                        }`}
                      >
                        <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {!isReversed ? (
                            <input
                              type="checkbox"
                              checked={isRowSelected}
                              onChange={() => toggleSelectRow(txn.id)}
                              className="rounded border-ink-border text-brand focus:ring-brand w-4 h-4 cursor-pointer"
                            />
                          ) : (
                            <span className="text-ink-muted text-[10px]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpandRow(txn.id);
                              }}
                              className="p-1 rounded hover:bg-canvas-subtle transition text-ink-muted hover:text-ink cursor-pointer shrink-0"
                              title={isExpanded ? "Collapse transaction actions" : "Click to view Refund & Chargeback options"}
                            >
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180 text-brand" : ""
                                }`}
                              />
                            </button>
                            <div>
                              <div className="font-mono font-bold text-ink whitespace-nowrap">{txn.voucherNumber || txn.id}</div>
                              <div className="text-[10px] text-ink-muted truncate max-w-[200px] whitespace-nowrap">
                                {txn.customerName || txn.externalReference || "Direct"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                          {txn.transactionDate}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-ink whitespace-nowrap">
                          ${txn.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">
                          ${(txn.additionalFee || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-emerald-700 whitespace-nowrap">
                          ${Math.max(0, Number(txn.amount || 0) - Number(txn.additionalFee || 0)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-purple-700 whitespace-nowrap">
                          {isReversed ? (
                            <span className="text-ink-muted font-normal">$0.00</span>
                          ) : (
                            <span>
                              ${comm.ourCommissionAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </td>
                        {isTwoParty && (
                          <td className="py-3 px-4 font-mono font-bold text-indigo-700 whitespace-nowrap">
                            {isReversed ? (
                              <span className="text-ink-muted font-normal">$0.00</span>
                            ) : (
                              <span>
                                ${comm.thirdPartyCommissionAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            )}
                          </td>
                        )}
                        <td className="py-3 px-4 font-mono font-bold whitespace-nowrap">
                          {isReversed ? (
                            <div className="text-red-600 font-bold whitespace-nowrap">
                              -${(isPaid ? appliedFee : comm.refundCalculation.totalClientDeduction).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              <span className="block text-[9px] text-ink-muted font-normal font-sans whitespace-nowrap">
                                {isPaid ? (txn.status === "Chargeback" ? "Alert & CB Fee Cut" : "Alert Fee Cut") : txn.status === "Chargeback" ? "Chargeback Debit" : "Policy Debit"}
                              </span>
                            </div>
                          ) : (
                            <span className="text-brand whitespace-nowrap">
                              ${comm.clientPayout.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-amber-700 whitespace-nowrap">
                          {isReversed ? "0.00" : comm.reserveAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                              isReversed
                                ? txn.status === "Chargeback"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-purple-50 text-purple-700 border border-purple-200"
                                : isPaid
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-800 border border-amber-200"
                            }`}
                          >
                            {isReversed ? txn.status.toUpperCase() : isPaid ? "PAID" : "NOT_PAID"}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {canEdit("MAIN_ACCOUNTS") ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleRelease(txn);
                              }}
                              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-bold transition shadow-xs cursor-pointer ${
                                txn.releaseStatus === "Released"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100"
                                  : "bg-brand text-white hover:bg-brand-hover border border-brand"
                              }`}
                              title={
                                txn.releaseStatus === "Released"
                                  ? "Released to Client Ledger (Click to revert to Unreleased)"
                                  : "Click to Release: Posts transaction to Client Ledger"
                              }
                            >
                              {txn.releaseStatus === "Released" ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Released</span>
                                </>
                              ) : (
                                <>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                  <span>Release</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                                txn.releaseStatus === "Released"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                              }`}
                            >
                              {txn.releaseStatus === "Released" ? "Released" : "Unreleased"}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {isReversed ? (
                            <button
                              onClick={() => {
                                setRefundingItem(txn);
                                setRefundNotes(txn.notes || (txn.status === "Chargeback" ? "Customer dispute / chargeback" : "Customer requested refund"));
                              }}
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition inline-flex items-center space-x-1 whitespace-nowrap ${
                                txn.status === "Chargeback"
                                  ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                  : "border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100"
                              }`}
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Policy Breakdown</span>
                            </button>
                          ) : (
                            <>
                              {canEdit("MAIN_ACCOUNTS") && (
                                <button
                                  onClick={() => togglePaidStatus(txn.id)}
                                  disabled={!isPaid && (clientStats.totalPayoutBalance <= 0 || txn.releaseStatus !== "Released")}
                                  className={`text-[11px] font-bold px-3 py-1 rounded-lg border transition whitespace-nowrap ${
                                    isPaid
                                      ? "bg-canvas-subtle border-ink-border text-ink hover:bg-canvas"
                                      : clientStats.totalPayoutBalance <= 0 || txn.releaseStatus !== "Released"
                                      ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60"
                                      : "bg-brand text-white border-brand hover:bg-brand-hover shadow-xs cursor-pointer"
                                  }`}
                                  title={
                                    !isPaid && txn.releaseStatus !== "Released"
                                      ? "Release transaction first to post it to Client Ledger before disbursing"
                                      : !isPaid && clientStats.totalPayoutBalance <= 0
                                      ? "Client has no available payout balance"
                                      : isPaid
                                      ? "Mark payout unpaid"
                                      : "Disburse payout"
                                  }
                                >
                                  {isPaid ? "Mark Unpaid" : "Disburse Payout"}
                                </button>
                              )}
                              <button
                                onClick={() => toggleExpandRow(txn.id)}
                                className="p-1 rounded text-ink-muted hover:text-brand hover:bg-brand-light transition"
                                title={isExpanded ? "Collapse options" : "Click to view Refund & Chargeback options"}
                              >
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>

                      {/* UNCOLLAPSED / EXPANDED SECTION */}
                      {isExpanded && (
                        <tr className="bg-canvas-subtle/40 border-b border-ink-border animate-in fade-in duration-150">
                          <td colSpan={isTwoParty ? 13 : 12} className="py-4 px-6 bg-gradient-to-r from-canvas-subtle/80 via-canvas to-canvas-subtle/80 border-l-4 border-l-brand">
                            <div className="space-y-3.5">
                              {/* Header Row */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ink-border/50 text-xs">
                                <div className="flex items-center space-x-2">
                                  <span className="font-black text-ink uppercase tracking-wider text-[11px]">
                                    Dispute &amp; Settlement Management
                                  </span>
                                  <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-blue-50 text-blue-700 border border-blue-200">
                                    {txn.voucherNumber || txn.id}
                                  </span>
                                  <span className="text-ink-muted text-[11px]">
                                    • Processor: {txn.paymentProcessorName || "Direct"} • Net Payout: ${comm.clientPayout.toFixed(2)}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-2 text-[11px]">
                                  <span className="text-ink-muted">Transaction Status:</span>
                                  <span className={`font-bold px-2 py-0.5 rounded-full ${
                                    txn.status === "Captured"
                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                      : txn.status === "Refunded"
                                      ? "bg-purple-100 text-purple-800 border border-purple-300"
                                      : txn.status === "Chargeback"
                                      ? "bg-red-100 text-red-800 border border-red-300"
                                      : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                                  }`}>
                                    {txn.status}
                                  </span>
                                </div>
                              </div>

                              {/* Two-Party Commission Breakdown Banner */}
                              {isTwoParty && (
                                <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas rounded-xl p-3 border border-ink-border shadow-xs">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                                      <Percent className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>Two-Party Commission Split:</span>
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                                    <span>
                                      Revenue (Our Profit): <strong className="text-purple-700 font-bold">${comm.ourCommissionAmount.toFixed(2)}</strong> ({comm.ourCommissionRate})
                                    </span>
                                    <span className="text-ink-muted">•</span>
                                    <span>
                                      Third Party Commission ({comm.thirdPartyName || "Agent"}): <strong className="text-indigo-700 font-bold">${comm.thirdPartyCommissionAmount.toFixed(2)}</strong> ({comm.thirdPartyCommissionRate})
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Action Row: Alert Fee Option (Auto $40) + Refund & Chargeback Buttons */}
                              <div className="flex flex-wrap items-center justify-between gap-4 bg-canvas rounded-xl p-3 border border-ink-border shadow-xs">
                                {/* Option: Alert Fee (Auto 40) */}
                                <div className="flex items-center space-x-3">
                                  <label className="text-xs font-bold text-ink whitespace-nowrap flex items-center gap-1.5">
                                    <span>Alert Fee:</span>
                                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                      Auto: $40.00
                                    </span>
                                  </label>
                                  <div className="relative">
                                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-muted pointer-events-none">
                                      $
                                    </span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      disabled={isReversed}
                                      value={notifCharge}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) => {
                                        e.stopPropagation();
                                        setNotificationCharge(txn.id, parseFloat(e.target.value) || 0);
                                      }}
                                      className="w-24 text-xs font-mono font-bold pl-6 pr-2.5 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink focus:outline-none focus:border-brand disabled:opacity-60 disabled:cursor-not-allowed"
                                      placeholder="40.00"
                                    />
                                  </div>
                                  <span className="text-[10px] text-ink-muted">
                                    (Fee debited to client for dispute alert)
                                  </span>
                                </div>

                                {/* Refund & Chargeback Buttons */}
                                <div className="flex flex-wrap items-center gap-2">
                                  {isReversed ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className={`text-xs font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${
                                        txn.status === "Chargeback"
                                          ? "bg-red-50 text-red-800 border-red-200"
                                          : "bg-purple-50 text-purple-800 border-purple-200"
                                      }`}>
                                        <ShieldAlert className="w-4 h-4" />
                                        <span>
                                          Marked as {txn.status.toUpperCase()} ({isPaid ? `Fee Cut: -$${appliedFee.toFixed(2)} on paid payout` : `Clawback: -$${comm.refundCalculation.totalClientDeduction.toFixed(2)}`})
                                        </span>
                                      </span>
                                      {canEdit("MAIN_ACCOUNTS") && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleRevertToCaptured(txn);
                                          }}
                                          className="text-xs font-bold px-3 py-1.5 rounded-lg border border-ink-border bg-canvas hover:bg-canvas-subtle text-ink transition shadow-xs cursor-pointer flex items-center gap-1.5"
                                        >
                                          <RotateCcw className="w-3.5 h-3.5" />
                                          <span>Revert to Active</span>
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    canEdit("MAIN_ACCOUNTS") && (
                                      <div className="flex flex-wrap items-center gap-2">
                                        {isPaid && (
                                          <span className="text-[10px] font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 inline-flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                            PAID TXN • Refund cuts ${notifCharge.toFixed(2)} Alert Fee • Chargeback cuts ${(notifCharge + 50).toFixed(2)}
                                          </span>
                                        )}
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleProcessRefund(txn, notifCharge);
                                          }}
                                          className="text-xs font-bold px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                                          title={isPaid ? `Refund on paid payout: cuts $${notifCharge.toFixed(2)} Alert Fee from client` : `Process customer refund with $${notifCharge.toFixed(2)} Alert Fee`}
                                        >
                                          <RotateCcw className="w-3.5 h-3.5" />
                                          <span>{isPaid ? `Refund (Cut $${notifCharge.toFixed(2)})` : `Refund ($${notifCharge.toFixed(2)} Alert Fee)`}</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleProcessChargeback(txn, notifCharge);
                                          }}
                                          className="text-xs font-bold px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                                          title={`Chargeback: $${notifCharge.toFixed(2)} Alert Fee + $50.00 Mandatory Fee = $${(notifCharge + 50).toFixed(2)} total fee cut`}
                                        >
                                          <AlertTriangle className="w-3.5 h-3.5" />
                                          <span>Chargeback (Cut ${(notifCharge + 50).toFixed(2)})</span>
                                        </button>
                                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-1 rounded inline-flex items-center gap-1">
                                          +$50 Mandatory Fee Applies
                                        </span>
                                      </div>
                                    )
                                  )}
                                </div>
                              </div>

                              {/* Breakdown Preview */}
                              {isPaid ? (
                                <div className="bg-canvas/70 border border-ink-border/70 rounded-lg p-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 text-ink-muted">
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                    <span className="text-emerald-700 font-bold">✓ Net Payout Disbursed (${comm.clientPayout.toFixed(2)})</span>
                                    {isReversed ? (
                                      <span>{txn.status === "Chargeback" ? "Alert & Mandatory CB Fee" : "Alert Fee"} Applied: <strong className="text-red-700 font-mono font-bold">${appliedFee.toFixed(2)}</strong></span>
                                    ) : (
                                      <>
                                        <span>• Refund Cut: <strong className="text-purple-700 font-mono font-bold">-${notifCharge.toFixed(2)}</strong> (Alert Fee)</span>
                                        <span>• Chargeback Cut: <strong className="text-red-700 font-mono font-bold">-${(notifCharge + 50).toFixed(2)}</strong> (Alert Fee ${notifCharge.toFixed(2)} + $50 Mandatory Fee)</span>
                                      </>
                                    )}
                                    <span className="text-ink-muted italic">(Full payout is not debited; only dispute fee is cut from client balance)</span>
                                  </div>
                                  <div className="font-mono text-xs">
                                    <span className="text-ink-muted mr-1.5">Net Cut from Client Balance:</span>
                                    <strong className="text-red-600 font-bold">
                                      -${appliedFee.toFixed(2)}
                                    </strong>
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-canvas/70 border border-ink-border/70 rounded-lg p-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 text-ink-muted">
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                    <span>Policy: <strong className="text-ink">{comm.refundCalculation.methodName}</strong></span>
                                    <span>Client Payout: <strong className="text-ink">${comm.clientPayout.toFixed(2)}</strong></span>
                                    <span>Merchant Fee: <strong className="text-ink">+${comm.merchantFee.toFixed(2)}</strong></span>
                                    {comm.refundCalculation.foundaPayFeeDeduction > 0 && (
                                      <span>Fee Recovery: <strong className="text-ink">+${comm.refundCalculation.foundaPayFeeDeduction.toFixed(2)}</strong></span>
                                    )}
                                    <span>Alert Fee: <strong className="text-amber-700">+${notifCharge.toFixed(2)}</strong></span>
                                    <span className="text-red-700 font-semibold">(+$50 Mandatory Fee on Chargeback)</span>
                                  </div>
                                  <div className="font-mono text-xs flex items-center gap-3">
                                    <span>Refund Net Debit: <strong className="text-purple-700 font-bold">-${comm.refundCalculation.totalClientDeduction.toFixed(2)}</strong></span>
                                    <span>CB Net Debit: <strong className="text-red-600 font-bold">-${(comm.refundCalculation.totalClientDeduction + 50).toFixed(2)}</strong></span>
                                  </div>
                                </div>
                              )}
                            </div>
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

      {/* Process Refund / Chargeback Modal (Uses Client's Configured Refund Policy) */}
      {refundingItem && (() => {
        const comm = calculateCommissionAndPayout(refundingItem, selectedClient);
        const refundCalc = comm.refundCalculation;
        const methodKey = (refundCalc?.methodId || selectedClient?.refundMethod || "METHOD_1") as keyof typeof CALCULATION_METHODS;
        const methodMeta = CALCULATION_METHODS[methodKey] || CALCULATION_METHODS.METHOD_1;
        const isAlreadyRefunded = refundingItem.status === "Refunded";

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-canvas border border-ink-border rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-auto">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-ink-border">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-ink uppercase tracking-tight">
                      {isAlreadyRefunded ? "Refund Policy & Recovery Record" : "Process Transaction Refund"}
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      Applied Client Recovery Policy: <strong className="text-purple-700">{methodMeta.name}</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setRefundingItem(null)}
                  className="text-ink-muted hover:text-ink p-1 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Client & Policy Rule Banner */}
              <div className="p-3.5 bg-canvas-subtle rounded-xl border border-ink-border space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-ink text-sm">{selectedClient?.name || refundingItem.clientName || "Direct Client"}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      {refundingItem.voucherNumber || refundingItem.id}
                    </span>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${methodMeta.badgeColor}`}>
                    {methodMeta.badge}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  {methodMeta.description}
                </p>
                <div className="text-[10px] font-mono text-purple-700 bg-purple-50/60 px-2 py-1 rounded border border-purple-200/60">
                  Formula: <strong>{methodMeta.formulaShort}</strong>
                </div>
              </div>

              {/* Itemized Financial Clawback Breakdown */}
              <div className="space-y-1.5 text-xs">
                <div className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                  Itemized Recovery Calculation
                </div>
                <div className="bg-canvas border border-ink-border rounded-xl divide-y divide-ink-border overflow-hidden">
                  <div className="flex justify-between items-center py-2 px-3">
                    <span className="text-ink-muted">Original Gross Transaction:</span>
                    <span className="font-mono font-bold text-ink">
                      ${Number(refundingItem.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 px-3">
                    <div>
                      <span className="text-ink font-medium">1. Client Payout Returned:</span>
                      <span className="block text-[10px] text-ink-muted">Original net settlement disbursed/due</span>
                    </div>
                    <span className="font-mono font-bold text-ink">
                      ${refundCalc.payoutAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 px-3">
                    <div>
                      <span className="text-ink font-medium">2. Merchant Processing Fee:</span>
                      <span className="block text-[10px] text-ink-muted">Non-refundable gateway processing fee</span>
                    </div>
                    <span className="font-mono font-bold text-blue-600">
                      +${refundCalc.merchantFeeAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 px-3">
                    <div>
                      <span className="text-ink font-medium">3. In-House Commission Recovery:</span>
                      <span className="block text-[10px] text-ink-muted">
                        {methodKey === "METHOD_1" ? "50% recovered | 50% goodwill absorbed" : methodKey === "METHOD_2" ? "100% waived by us" : "100% full recovery"}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-purple-700">
                      {refundCalc.foundaPayFeeDeduction > 0
                        ? `+$${refundCalc.foundaPayFeeDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}`
                        : "$0.00 (Waived)"}
                    </span>
                  </div>
                  {refundCalc.processorFeeAmount > 0 && (
                    <div className="flex justify-between items-center py-2 px-3">
                      <div>
                        <span className="text-ink font-medium">4. Processor Chargeback Surcharge:</span>
                        <span className="block text-[10px] text-ink-muted">Imposed dispute charge</span>
                      </div>
                      <span className="font-mono font-bold text-amber-700">
                        +${refundCalc.processorFeeAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  {/* Net Clawback Highlight Row */}
                  <div className="flex justify-between items-center p-3.5 bg-purple-50/70 border-t border-purple-200">
                    <div>
                      <span className="text-xs font-black text-purple-900 block uppercase tracking-wide">
                        Total Client Recovery Debit:
                      </span>
                      <span className="text-[10px] text-purple-700 font-medium">
                        Deducted from Client Payout Balance
                      </span>
                    </div>
                    <span className="text-base font-black font-mono text-red-600 bg-white px-2.5 py-1 rounded-md border border-purple-200 shadow-xs">
                      -${refundCalc.totalClientDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Refund Reason / Memo */}
              <div>
                <label className="block text-xs font-bold text-ink mb-1">Refund Reason / Memo</label>
                <input
                  type="text"
                  value={refundNotes}
                  onChange={(e) => setRefundNotes(e.target.value)}
                  placeholder="e.g. Customer refund requested, consignment cancelled..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              {/* Payout Sent Warning Banner */}
              {paidTxnIds.includes(refundingItem.id) && !isAlreadyRefunded && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2 text-xs text-amber-900 font-semibold">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Refund Blocked: Payment payout was already sent to client. Mark payout unpaid first if you need to process a refund.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-ink-border">
                {isAlreadyRefunded ? (
                  <button
                    type="button"
                    onClick={() => handleRevertRefund(refundingItem)}
                    className="text-xs font-bold px-3 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition flex items-center space-x-1.5"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Revert Status to Captured</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setRefundingItem(null)}
                    className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
                  >
                    Cancel
                  </button>
                  {!isAlreadyRefunded && (
                    <button
                      type="button"
                      disabled={paidTxnIds.includes(refundingItem.id)}
                      onClick={handleConfirmRefund}
                      className={`text-xs font-bold px-4 py-2 rounded-lg transition flex items-center space-x-1.5 ${
                        paidTxnIds.includes(refundingItem.id)
                          ? "bg-zinc-200 text-zinc-400 border border-zinc-300 cursor-not-allowed"
                          : "bg-purple-700 hover:bg-purple-800 text-white shadow-xs"
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Confirm & Apply Refund</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Disburse Custom Payout Amount Modal */}
      {customPayoutModalOpen && selectedClient && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand/10 border border-brand/20 text-brand flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-ink uppercase tracking-tight">
                    Disburse Custom Payout Amount
                  </h3>
                  <p className="text-[11px] text-ink-muted">
                    Client: <strong className="text-ink">{selectedClient.name}</strong> ({selectedClient.clientCode})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCustomPayoutModalOpen(false)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current Available Balance Card */}
            <div className="bg-canvas-subtle border border-ink-border rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted block">
                  Current Available Payout Balance
                </span>
                <span className="text-xs text-ink-muted">Net unsettled payable to client</span>
              </div>
              <div className="text-right">
                <span className="text-xl font-mono font-black text-brand">
                  ${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {clientStats.totalPayoutBalance <= 0 && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>
                  <strong>Client has $0.00 balance:</strong> {selectedClient.name} currently has no available payout balance. Disbursement cannot be processed.
                </span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleCreateCustomPayout} className="space-y-4">
              {/* Amount */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-ink">
                    Amount to Disburse ($) *
                  </label>
                  {clientStats.totalPayoutBalance > 0 && (
                    <span className="text-[10px] text-ink-muted font-medium">
                      Max: ${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-muted">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={customPayoutAmount}
                    onChange={(e) => setCustomPayoutAmount(e.target.value)}
                    className="w-full text-base pl-8 pr-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-bold focus:outline-none focus:border-brand"
                  />
                </div>

                {parseFloat(customPayoutAmount) > clientStats.totalPayoutBalance && clientStats.totalPayoutBalance > 0 && (
                  <div className="mt-2 p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center space-x-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                    <span>
                      Disbursement amount cannot exceed available balance (${clientStats.totalPayoutBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}).
                    </span>
                  </div>
                )}

                {/* Quick Chips */}
                {clientStats.totalPayoutBalance > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {clientStats.totalPayoutBalance >= 250 && (
                      <button
                        type="button"
                        onClick={() => setCustomPayoutAmount("250.00")}
                        className="text-[10px] font-bold px-2 py-1 rounded bg-canvas-subtle border border-ink-border text-ink hover:bg-canvas transition cursor-pointer"
                      >
                        $250
                      </button>
                    )}
                    {clientStats.totalPayoutBalance >= 500 && (
                      <button
                        type="button"
                        onClick={() => setCustomPayoutAmount("500.00")}
                        className="text-[10px] font-bold px-2 py-1 rounded bg-canvas-subtle border border-ink-border text-ink hover:bg-canvas transition cursor-pointer"
                      >
                        $500
                      </button>
                    )}
                    {clientStats.totalPayoutBalance >= 1000 && (
                      <button
                        type="button"
                        onClick={() => setCustomPayoutAmount("1000.00")}
                        className="text-[10px] font-bold px-2 py-1 rounded bg-canvas-subtle border border-ink-border text-ink hover:bg-canvas transition cursor-pointer"
                      >
                        $1,000
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setCustomPayoutAmount(
                          (clientStats.totalPayoutBalance * 0.5).toFixed(2)
                        )
                      }
                      className="text-[10px] font-bold px-2 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition cursor-pointer"
                    >
                      50% (${(clientStats.totalPayoutBalance * 0.5).toFixed(2)})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomPayoutAmount(
                          clientStats.totalPayoutBalance.toFixed(2)
                        )
                      }
                      className="text-[10px] font-bold px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                    >
                      100% Full Balance (${clientStats.totalPayoutBalance.toFixed(2)})
                    </button>
                  </div>
                )}
              </div>

              {/* Remaining Balance Preview */}
              {parseFloat(customPayoutAmount) > 0 && (
                <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
                  <span className="text-emerald-900 font-medium">
                    Remaining Balance after payout:
                  </span>
                  <span className="font-mono font-bold text-emerald-900 text-sm">
                    ${Math.max(
                      0,
                      clientStats.totalPayoutBalance - (parseFloat(customPayoutAmount) || 0)
                    ).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              {/* Payout Method & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Payout Method *
                  </label>
                  <select
                    value={customPayoutMethod}
                    onChange={(e) => setCustomPayoutMethod(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  >
                    {payoutMethods.length > 0 ? (
                      payoutMethods.map((pm) => (
                        <option key={pm.id} value={pm.name}>
                          {pm.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Wire Transfer">Wire Transfer</option>
                        <option value="ACH">ACH</option>
                        <option value="USDT / Crypto">USDT / Crypto</option>
                        <option value="PayPal">PayPal</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Zelle">Zelle</option>
                        <option value="Cash">Cash</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Disbursement Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={customPayoutDate}
                    onChange={(e) => setCustomPayoutDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Reference / Memo */}
              <div>
                <label className="block text-xs font-bold text-ink mb-1">
                  Disbursement Reference / Audit Memo
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bank Wire Ref #98124, USDT Hash: 0x..., Batch partial settlement"
                  value={customPayoutNotes}
                  onChange={(e) => setCustomPayoutNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink focus:outline-none focus:border-brand"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-ink-border flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setCustomPayoutModalOpen(false)}
                  className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    clientStats.totalPayoutBalance <= 0 ||
                    !customPayoutAmount ||
                    isNaN(parseFloat(customPayoutAmount)) ||
                    parseFloat(customPayoutAmount) <= 0 ||
                    parseFloat(customPayoutAmount) > clientStats.totalPayoutBalance
                  }
                  className={`text-xs font-bold px-5 py-2 rounded-lg transition shadow-sm flex items-center space-x-1.5 ${
                    clientStats.totalPayoutBalance <= 0 ||
                    !customPayoutAmount ||
                    isNaN(parseFloat(customPayoutAmount)) ||
                    parseFloat(customPayoutAmount) <= 0 ||
                    parseFloat(customPayoutAmount) > clientStats.totalPayoutBalance
                      ? "bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300"
                      : "bg-brand text-white hover:bg-brand-hover cursor-pointer"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Confirm &amp; Disburse Payout
                    {parseFloat(customPayoutAmount) > 0
                      ? ` ($${parseFloat(customPayoutAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })})`
                      : ""}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Monthly Ledger Modal */}
      {monthlyLedgerOpen && selectedClient && (() => {
        const activeMonthData =
          monthlyLedgerSummary.monthlyList.find((m) => m.month === selectedMonth) ||
          monthlyLedgerSummary.monthlyList[0] || {
            month: selectedMonth || "Current",
            monthName: selectedMonth || "Current Month",
            openingBalance: Number(selectedClient.previousBalance) || 0,
            txnCount: 0,
            grossVolume: 0,
            merchantFees: 0,
            netReceivable: 0,
            ourCommission: 0,
            thirdPartyCommission: 0,
            reservesHeld: 0,
            netPayoutEarned: 0,
            refundDebits: 0,
            payoutsDisbursed: 0,
            closingBalance: Number(selectedClient.previousBalance) || 0,
          };

        const activeEntries =
          monthlyLedgerSummary.itemizedEntriesByMonth[selectedMonth] || [];

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in">
            <div className="bg-canvas border border-ink-border rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl my-auto overflow-hidden">
              {/* Modal Header */}
              <div className="p-5 border-b border-ink-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-canvas-subtle/40">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-base font-black text-ink uppercase tracking-tight">
                        Monthly Settlement Ledger
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                        {selectedClient.clientCode}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Client: <strong className="text-ink">{selectedClient.name}</strong> • Gateway:{" "}
                      <strong className="text-ink">{selectedClient.paymentProcessorName || "Direct Banking"}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Month Selector */}
                  <div className="flex items-center space-x-1.5 bg-canvas border border-ink-border rounded-lg px-2.5 py-1">
                    <span className="text-[10px] font-bold text-ink-muted uppercase">Month:</span>
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="text-xs font-bold text-ink bg-transparent focus:outline-none cursor-pointer"
                    >
                      {availableMonths.map((m) => {
                        const [y, mo] = m.split("-");
                        const d = new Date(Number(y), Number(mo) - 1, 1);
                        const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
                        return (
                          <option key={m} value={m}>
                            {label} ({m})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Print Button */}
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-ink-border bg-canvas text-ink hover:bg-canvas-subtle transition"
                    title="Print Monthly Statement"
                  >
                    <Printer className="w-3.5 h-3.5 text-ink-muted" />
                    <span>Print</span>
                  </button>

                  {/* Export CSV Button */}
                  <button
                    onClick={exportMonthlyLedgerCSV}
                    className="inline-flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-ink-border bg-canvas text-ink hover:bg-canvas-subtle transition"
                    title="Download Statement CSV"
                  >
                    <Download className="w-3.5 h-3.5 text-ink-muted" />
                    <span>Export CSV</span>
                  </button>

                  {/* Close Button */}
                  <button
                    onClick={() => setMonthlyLedgerOpen(false)}
                    className="text-ink-muted hover:text-ink p-1.5 rounded-lg hover:bg-canvas-subtle transition ml-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* View Switcher Tabs */}
              <div className="flex border-b border-ink-border px-5 bg-canvas-subtle/20">
                <button
                  onClick={() => setLedgerViewTab("itemized")}
                  className={`text-xs font-bold py-2.5 px-4 border-b-2 transition flex items-center space-x-1.5 ${
                    ledgerViewTab === "itemized"
                      ? "border-brand text-brand bg-brand/5"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Itemized Statement &amp; Running Balance ({activeMonthData.monthName})</span>
                </button>
                <button
                  onClick={() => setLedgerViewTab("monthly_overview")}
                  className={`text-xs font-bold py-2.5 px-4 border-b-2 transition flex items-center space-x-1.5 ${
                    ledgerViewTab === "monthly_overview"
                      ? "border-brand text-brand bg-brand/5"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Multi-Month Executive Summary</span>
                </button>
              </div>

              {/* Modal Body with Scroll */}
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {/* Monthly Financial Health KPI Strip */}
                <div className={`grid grid-cols-2 sm:grid-cols-4 ${isTwoParty ? "lg:grid-cols-8" : "lg:grid-cols-6"} gap-2.5 text-xs`}>
                  <div className="bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                    <span className="text-[10px] text-ink-muted block uppercase font-bold tracking-wider">
                      Opening Balance
                    </span>
                    <span className="text-sm font-mono font-bold text-ink">
                      ${activeMonthData.openingBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-ink-muted block mt-0.5">Month start roll-forward</span>
                  </div>

                  <div className="bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                    <span className="text-[10px] text-ink-muted block uppercase font-bold tracking-wider">
                      Gross Collected
                    </span>
                    <span className="text-sm font-mono font-bold text-ink">
                      ${activeMonthData.grossVolume.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-blue-600 block mt-0.5 font-medium">
                      Net Rec: ${activeMonthData.netReceivable.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                    <span className="text-[10px] text-ink-muted block uppercase font-bold tracking-wider">
                      Processor Fees
                    </span>
                    <span className="text-sm font-mono font-bold text-blue-600">
                      -${activeMonthData.merchantFees.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-ink-muted block mt-0.5">Gateway fees</span>
                  </div>

                  {/* Revenue / Commission */}
                  <div className="bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                    <span className="text-[10px] text-ink-muted block uppercase font-bold tracking-wider">
                      {isTwoParty ? "Revenue (Comm)" : "Comm & Reserves"}
                    </span>
                    <span className="text-sm font-mono font-bold text-amber-700">
                      -${(isTwoParty ? activeMonthData.ourCommission : (activeMonthData.ourCommission + activeMonthData.reservesHeld)).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-ink-muted block mt-0.5">
                      {isTwoParty
                        ? "Platform commission"
                        : `Fee: $${activeMonthData.ourCommission.toFixed(0)} | Res: $${activeMonthData.reservesHeld.toFixed(0)}`}
                    </span>
                  </div>

                  {/* Third Party Commission (when two-party active) */}
                  {isTwoParty && (
                    <div className="bg-canvas-subtle p-3 rounded-xl border border-indigo-200 bg-indigo-50/20">
                      <span className="text-[10px] text-indigo-700 block uppercase font-bold tracking-wider">
                        Third Party
                      </span>
                      <span className="text-sm font-mono font-bold text-indigo-700">
                        -${(activeMonthData.thirdPartyCommission || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[9px] text-indigo-600 block mt-0.5 truncate" title={selectedClient.thirdPartyName || "Agent"}>
                        {selectedClient.thirdPartyName ? `Agent: ${selectedClient.thirdPartyName}` : "Agent commission"}
                      </span>
                    </div>
                  )}

                  {/* Reserves Held (separate card when two-party active) */}
                  {isTwoParty && (
                    <div className="bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                      <span className="text-[10px] text-ink-muted block uppercase font-bold tracking-wider">
                        Reserves Held
                      </span>
                      <span className="text-sm font-mono font-bold text-ink">
                        -${activeMonthData.reservesHeld.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[9px] text-ink-muted block mt-0.5">Rolling security reserve</span>
                    </div>
                  )}

                  <div className="bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                    <span className="text-[10px] text-ink-muted block uppercase font-bold tracking-wider">
                      Payouts Cleared
                    </span>
                    <span className="text-sm font-mono font-bold text-purple-700">
                      -${activeMonthData.payoutsDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-emerald-700 block mt-0.5 font-medium">Transferred to client</span>
                  </div>

                  <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
                    <span className="text-[10px] text-emerald-900 block uppercase font-bold tracking-wider">
                      Ending Balance Due
                    </span>
                    <span className="text-base font-mono font-black text-emerald-800">
                      ${activeMonthData.closingBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-emerald-700 block mt-0.5 font-medium">Month-end payable</span>
                  </div>
                </div>

                {/* Tab 1: Itemized Statement & Running Balance */}
                {ledgerViewTab === "itemized" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-ink">Chronological Settlement Ledger</span>
                        <span className="text-ink-muted ml-2">
                          ({activeEntries.length} entries for {activeMonthData.monthName})
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        Agreed Commission: <strong>{selectedClient.commissionPercent}</strong> • Reserve:{" "}
                        <strong>{selectedClient.reservePercent}</strong>
                      </div>
                    </div>

                    <div className="border border-ink-border rounded-xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
                            <tr>
                              <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
                              <th className="py-3 px-4">Particulars</th>
                              <th className="py-3 px-4 text-right whitespace-nowrap">Debit</th>
                              <th className="py-3 px-4 text-right whitespace-nowrap">Credit</th>
                              <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-ink-border">
                            {activeEntries.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-ink-muted text-xs">
                                  No transaction or payout records for {activeMonthData.monthName}.
                                </td>
                              </tr>
                            ) : (
                              activeEntries.map((e) => (
                                <tr
                                  key={e.id}
                                  className={`hover:bg-canvas-subtle/60 transition ${
                                    e.type === "OPENING"
                                      ? "bg-blue-50/30 font-semibold"
                                      : e.type === "PAYOUT" || e.type === "CUSTOM_PAYOUT"
                                      ? "bg-purple-50/20"
                                      : e.type === "REFUND"
                                      ? "bg-red-50/20"
                                      : ""
                                  }`}
                                >
                                  <td className="py-3 px-4 whitespace-nowrap font-mono text-xs">
                                    <div className="font-bold text-ink">{e.date}</div>
                                    <div className="text-[10px] text-ink-muted">{e.time || "00:00:00"}</div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                      <span className="font-mono font-bold text-ink text-xs">
                                        {e.voucherNumber}
                                      </span>
                                      <span
                                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                                          e.type === "OPENING"
                                            ? "bg-blue-50 text-blue-700 border-blue-200"
                                            : e.type === "TXN"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : e.type === "PAYOUT" || e.type === "CUSTOM_PAYOUT"
                                            ? "bg-purple-50 text-purple-700 border-purple-200"
                                            : e.type === "OUTBOUND"
                                            ? "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200"
                                            : "bg-red-50 text-red-700 border-red-200"
                                        }`}
                                      >
                                        {e.type === "OPENING"
                                          ? "OPENING"
                                          : e.type === "TXN"
                                          ? "SALES EARNED"
                                          : e.type === "CUSTOM_PAYOUT"
                                          ? "CUSTOM DISBURSE"
                                          : e.type === "PAYOUT"
                                          ? "DISBURSEMENT"
                                          : e.type === "OUTBOUND"
                                          ? "OUTBOUND DEBIT"
                                          : "REFUND / CB DEBIT"}
                                      </span>
                                      {e.status && (
                                        <span className="text-[9px] font-semibold text-ink-muted">
                                          • {e.status}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs text-ink font-medium leading-snug">
                                      {e.description}
                                    </div>
                                    {e.method && (
                                      <div className="text-[10px] text-ink-muted font-medium mt-0.5">
                                        Method: <span className="font-semibold text-ink">{e.method}</span>
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap font-mono">
                                    {e.debit > 0 ? (
                                      <span className="font-bold text-red-600">
                                        ${e.debit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </span>
                                    ) : (
                                      <span className="text-ink-muted font-normal">—</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap font-mono">
                                    {e.credit > 0 ? (
                                      <span className="font-bold text-emerald-700">
                                        ${e.credit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </span>
                                    ) : (
                                      <span className="text-ink-muted font-normal">—</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap font-mono">
                                    <span
                                      className={`font-black text-sm ${
                                        e.runningBalance < 0
                                          ? "text-red-600"
                                          : e.runningBalance > 0
                                          ? "text-emerald-700"
                                          : "text-ink"
                                      }`}
                                    >
                                      ${e.runningBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                          {activeEntries.length > 0 && (() => {
                            const totalDebits = activeEntries.reduce((s, x) => s + (x.debit || 0), 0);
                            const totalCredits = activeEntries.reduce((s, x) => s + (x.credit || 0), 0);
                            return (
                              <tfoot className="bg-canvas-subtle border-t-2 border-ink-border font-bold text-xs">
                                <tr>
                                  <td colSpan={2} className="py-3 px-4 uppercase text-[10px] text-ink-muted font-bold tracking-wider">
                                    Month Movement &amp; Ending Balance
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono text-red-600 font-bold">
                                    {totalDebits > 0
                                      ? `$${totalDebits.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                      : "—"}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono text-emerald-700 font-bold">
                                    {totalCredits > 0
                                      ? `$${totalCredits.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                      : "—"}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-black text-sm">
                                    <span
                                      className={
                                        activeMonthData.closingBalance < 0
                                          ? "text-red-600"
                                          : activeMonthData.closingBalance > 0
                                          ? "text-emerald-700"
                                          : "text-ink"
                                      }
                                    >
                                      ${activeMonthData.closingBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Multi-Month Executive Summary */}
                {ledgerViewTab === "monthly_overview" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-ink">Multi-Month Consolidated Breakdown</span>
                        <span className="text-ink-muted ml-2">Month-over-month reconciliation</span>
                      </div>
                      <span className="text-[11px] text-ink-muted">All currency figures in USD ($)</span>
                    </div>

                    <div className="border border-ink-border rounded-xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
                            <tr>
                              <th className="py-2.5 px-3">Month</th>
                              <th className="py-2.5 px-3 text-right">Opening Bal</th>
                              <th className="py-2.5 px-3 text-center">Txns</th>
                              <th className="py-2.5 px-3 text-right">Gross Volume</th>
                              <th className="py-2.5 px-3 text-right">Merchant Fee</th>
                              <th className="py-2.5 px-3 text-right">Net Receivable</th>
                              <th className="py-2.5 px-3 text-right">Our Comm</th>
                              <th className="py-2.5 px-3 text-right">Reserve Held</th>
                              <th className="py-2.5 px-3 text-right">Disbursed</th>
                              <th className="py-2.5 px-3 text-right">Closing Balance</th>
                              <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-ink-border">
                            {monthlyLedgerSummary.monthlyList.map((m) => (
                              <tr
                                key={m.month}
                                className={`hover:bg-canvas-subtle/60 transition ${
                                  m.month === selectedMonth ? "bg-brand/5" : ""
                                }`}
                              >
                                <td className="py-2.5 px-3 font-bold text-ink whitespace-nowrap">
                                  {m.monthName}
                                  <span className="block text-[10px] font-mono text-ink-muted font-normal">
                                    {m.month}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right text-ink">
                                  ${m.openingBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold text-ink-muted">
                                  {m.txnCount}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right font-bold text-ink">
                                  ${m.grossVolume.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right text-blue-600">
                                  ${m.merchantFees.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right font-bold text-emerald-700">
                                  ${m.netReceivable.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right text-purple-700">
                                  ${m.ourCommission.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right text-amber-700">
                                  ${m.reservesHeld.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right font-bold text-purple-700">
                                  ${m.payoutsDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right font-black text-brand text-xs">
                                  ${m.closingBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    onClick={() => {
                                      setSelectedMonth(m.month);
                                      setLedgerViewTab("itemized");
                                    }}
                                    className="text-[11px] font-bold text-brand hover:text-brand-hover px-2 py-1 rounded hover:bg-brand/10 transition inline-flex items-center space-x-1"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Statement</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-ink-border bg-canvas-subtle/30 flex items-center justify-between text-xs">
                <div className="text-ink-muted">
                  Client: <strong className="text-ink">{selectedClient.name}</strong> • Account:{" "}
                  <strong className="text-ink">{selectedClient.clientCode}</strong>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setMonthlyLedgerOpen(false)}
                    className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border bg-canvas text-ink hover:bg-canvas-subtle transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
