"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  INITIAL_SALES_LOGS,
  INITIAL_CLIENTS,
  INITIAL_COMPANIES,
  INITIAL_BANKS,
  INITIAL_PROCESSORS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PAYOUT_METHODS,
  SalesLog,
  Client,
  PaymentProcessor,
  Bank,
  PaymentMethod,
  PayoutMethod,
} from "@/lib/initialData";
import { calculateCommissionAndPayout, CALCULATION_METHODS } from "@/lib/foundapay";
import ClientSearchSelector from "@/components/ClientSearchSelector";
import { CascadeDeleteModal, useCascadeDelete } from "@/components/CascadeDeleteModal";
import {
  Receipt,
  Plus,
  Search,
  Download,
  Pen,
  Trash2,
  Eye,
  CheckCircle2,
  X,
  Lock,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  Calendar,
  RotateCcw,
  AlertTriangle,
  ShieldAlert,
  Undo2,
} from "lucide-react";

export default function SalesLogPage() {
  const { user, canView, canEdit, canDelete } = useAuth();
  const {
    pendingCascade,
    acknowledged,
    setAcknowledged,
    isDeleting,
    cascadeError,
    requestDelete,
    confirmCascadeDelete,
    cancelCascade,
  } = useCascadeDelete();
  const [salesLogs, setSalesLogs] = useState<SalesLog[]>(INITIAL_SALES_LOGS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [processors, setProcessors] = useState<PaymentProcessor[]>(INITIAL_PROCESSORS);
  const [banks, setBanks] = useState<Bank[]>(INITIAL_BANKS);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(INITIAL_PAYMENT_METHODS);
  const [payoutMethods, setPayoutMethods] = useState<PayoutMethod[]>(INITIAL_PAYOUT_METHODS);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [payoutFilter, setPayoutFilter] = useState("ALL");
  const [procFilter, setProcFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [depositedFilter, setDepositedFilter] = useState("ALL");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [paidTxnIds, setPaidTxnIds] = useState<string[]>([]);
  const [payoutRecords, setPayoutRecords] = useState<any[]>([]);

  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SalesLog | null>(null);
  const [viewingItem, setViewingItem] = useState<SalesLog | null>(null);
  const [refundingItem, setRefundingItem] = useState<SalesLog | null>(null);
  const [refundNotes, setRefundNotes] = useState<string>("Customer requested refund / settlement reversal");

  const viewingClient = useMemo(() => {
    if (!viewingItem) return null;
    return (
      clients.find(
        (c) =>
          c.id === viewingItem.clientId ||
          (c.clientCode && c.clientCode.toLowerCase() === (viewingItem.clientId || "").toLowerCase()) ||
          c.name.toLowerCase() === (viewingItem.clientName || "").toLowerCase() ||
          (c.clientCode && c.clientCode.toLowerCase() === (viewingItem.clientName || "").toLowerCase())
      ) || null
    );
  }, [viewingItem, clients]);

  const viewingCommission = useMemo(() => {
    if (!viewingItem) return null;
    return calculateCommissionAndPayout(viewingItem, viewingClient);
  }, [viewingItem, viewingClient]);

  const refundingClient = useMemo(() => {
    if (!refundingItem) return null;
    return (
      clients.find(
        (c) =>
          c.id === refundingItem.clientId ||
          (c.clientCode && c.clientCode.toLowerCase() === (refundingItem.clientId || "").toLowerCase()) ||
          c.name.toLowerCase() === (refundingItem.clientName || "").toLowerCase() ||
          (c.clientCode && c.clientCode.toLowerCase() === (refundingItem.clientName || "").toLowerCase())
      ) || null
    );
  }, [refundingItem, clients]);

  const refundingCommission = useMemo(() => {
    if (!refundingItem) return null;
    return calculateCommissionAndPayout(refundingItem, refundingClient);
  }, [refundingItem, refundingClient]);

  const [merchantFeePercent, setMerchantFeePercent] = useState<string>("2.50");

  const [formData, setFormData] = useState({
    voucherNumber: "",
    transactionDate: new Date().toISOString().split("T")[0],
    direction: "Received" as "Received" | "Sent",
    clientId: "",
    clientName: "",
    customerName: "",
    amount: 1000,
    additionalFee: 25,
    reservePercent: "5.0%",
    commissionPercent: "10.0%",
    commissionStructure: "ONE_PARTY" as "ONE_PARTY" | "TWO_PARTY",
    thirdPartyCommissionPercent: "0%",
    thirdPartyName: "",
    paymentProcessorId: "",
    paymentProcessorName: "",
    externalReference: "",
    paymentMethodId: "",
    paymentMethodName: "",
    payoutMethodId: "",
    payoutMethodName: "",
    bankId: "",
    bankName: "",
    status: "Captured" as "Captured" | "Pending" | "Hold" | "Refunded" | "Chargeback",
    depositedStatus: "" as "" | "Deposited" | "Hold",
    notes: "",
  });

  // Tab navigation: "inbound" | "outbound"
  const [activeTab, setActiveTab] = useState<"inbound" | "outbound">("inbound");

  // Auto-generate voucher number helper
  const generateVoucherNumber = (prefix = "VCH") => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomSeq = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${today}-${randomSeq}`;
  };

  // Dedicated Outbound Form State (Fields requested: Client Search, Date, Description, Amount, Customer Name, Auto-generate ID)
  const [outboundForm, setOutboundForm] = useState({
    clientId: "",
    clientName: "",
    transactionDate: new Date().toISOString().split("T")[0],
    description: "",
    amount: "",
    customerName: "",
    voucherNumber: "",
    paymentProcessorId: "",
    paymentProcessorName: "",
    paymentMethodId: "",
    paymentMethodName: "",
    payoutMethodId: "",
    payoutMethodName: "",
    bankId: "",
    bankName: "",
  });

  // Outbound Filters
  const [searchOutbound, setSearchOutbound] = useState("");
  const [statusFilterOutbound, setStatusFilterOutbound] = useState("ALL");
  const [clientFilterOutbound, setClientFilterOutbound] = useState("ALL");
  const [dateStartOutbound, setDateStartOutbound] = useState("");
  const [dateEndOutbound, setDateEndOutbound] = useState("");

  const selectedOutboundClient = useMemo(() => {
    if (!outboundForm.clientId) return null;
    return clients.find((c) => c.id === outboundForm.clientId) || null;
  }, [clients, outboundForm.clientId]);

  const [alertNotice, setAlertNotice] = useState<string | null>(null);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const loadFromMysql = () => {
    fetch("/api/data")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          if (res.data.salesLogs) setSalesLogs(res.data.salesLogs);
          if (res.data.clients) setClients(res.data.clients);
          if (res.data.paymentProcessors) setProcessors(res.data.paymentProcessors);
          if (res.data.banks) setBanks(res.data.banks);
          if (res.data.paymentMethods) setPaymentMethods(res.data.paymentMethods);
          if (res.data.payoutMethods) setPayoutMethods(res.data.payoutMethods);
          if (res.data.paidPayoutIds) setPaidTxnIds(res.data.paidPayoutIds);
          if (res.data.payoutRecords) setPayoutRecords(res.data.payoutRecords);
        }
      })
      .catch((e) => console.error("MySQL sales load error:", e));
  };

  useEffect(() => {
    // Immediate load from local cache merged with master seed
    try {
      const storedLogs = localStorage.getItem("erp_sales_logs");
      if (storedLogs) {
        const parsed = JSON.parse(storedLogs);
        const map = new Map<string, SalesLog>();
        INITIAL_SALES_LOGS.forEach((log) => map.set(log.id, log));
        if (Array.isArray(parsed)) {
          parsed.forEach((log) => {
            if (log && log.id) map.set(log.id, { ...map.get(log.id), ...log });
          });
        }
        setSalesLogs(Array.from(map.values()));
      }
      const storedClients = localStorage.getItem("erp_master_clients");
      if (storedClients) {
        const parsed = JSON.parse(storedClients);
        const map = new Map<string, any>();
        INITIAL_CLIENTS.forEach((c) => map.set(c.id, c));
        if (Array.isArray(parsed)) {
          parsed.forEach((c) => {
            if (c && c.id) map.set(c.id, { ...map.get(c.id), ...c });
          });
        }
        setClients(Array.from(map.values()));
      }
      const storedProcs = localStorage.getItem("erp_master_processors");
      if (storedProcs) setProcessors(JSON.parse(storedProcs));
      const storedBanks = localStorage.getItem("erp_master_banks");
      if (storedBanks) setBanks(JSON.parse(storedBanks));
      const storedPaid = localStorage.getItem("erp_paid_payout_ids");
      if (storedPaid) setPaidTxnIds(JSON.parse(storedPaid));
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    // Fetch live from MySQL
    loadFromMysql();

    const handleSync = () => loadFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("erp_sales_logs", JSON.stringify(salesLogs));
    }
  }, [salesLogs, mounted]);

  // Split Inbound vs Outbound
  const inboundLogs = useMemo(() => {
    return salesLogs.filter((item) => item.direction !== "Sent");
  }, [salesLogs]);

  const outboundLogs = useMemo(() => {
    return salesLogs.filter((item) => item.direction === "Sent");
  }, [salesLogs]);

  const inboundCount = inboundLogs.length;
  const outboundCount = outboundLogs.length;

  // Filtered Inbound transactions
  const filtered = useMemo(() => {
    return inboundLogs.filter((item) => {
      const q = search.toLowerCase();
      const matchesSearch =
        item.voucherNumber?.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        (item.clientName || "").toLowerCase().includes(q) ||
        (item.customerName || "").toLowerCase().includes(q) ||
        (item.externalReference || "").toLowerCase().includes(q) ||
        (item.notes || "").toLowerCase().includes(q);

      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter;
      const matchesProc = procFilter === "ALL" || item.paymentProcessorId === procFilter;
      const matchesClient = clientFilter === "ALL" || item.clientId === clientFilter;
      const matchesPayout =
        payoutFilter === "ALL" ||
        (payoutFilter === "PAID" && paidTxnIds.includes(item.id)) ||
        (payoutFilter === "DUE" && !paidTxnIds.includes(item.id));
      const matchesDeposited =
        depositedFilter === "ALL" ||
        (depositedFilter === "Deposited" && item.depositedStatus === "Deposited") ||
        (depositedFilter === "Hold" && item.depositedStatus === "Hold") ||
        (depositedFilter === "UNSELECTED" && !item.depositedStatus);

      let matchesDate = true;
      if (dateStart && item.transactionDate < dateStart) matchesDate = false;
      if (dateEnd && item.transactionDate > dateEnd) matchesDate = false;

      return matchesSearch && matchesStatus && matchesProc && matchesClient && matchesPayout && matchesDeposited && matchesDate;
    });
  }, [inboundLogs, search, statusFilter, procFilter, clientFilter, payoutFilter, depositedFilter, paidTxnIds, dateStart, dateEnd]);

  // Filtered Outbound transactions
  const filteredOutbound = useMemo(() => {
    return outboundLogs.filter((item) => {
      const q = searchOutbound.toLowerCase();
      const matchesSearch =
        !q ||
        item.voucherNumber?.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        (item.clientName || "").toLowerCase().includes(q) ||
        (item.customerName || "").toLowerCase().includes(q) ||
        (item.externalReference || "").toLowerCase().includes(q) ||
        (item.notes || "").toLowerCase().includes(q);

      const matchesStatus = statusFilterOutbound === "ALL" || item.status === statusFilterOutbound;
      const matchesClient = clientFilterOutbound === "ALL" || item.clientId === clientFilterOutbound;

      let matchesDate = true;
      if (dateStartOutbound && item.transactionDate < dateStartOutbound) matchesDate = false;
      if (dateEndOutbound && item.transactionDate > dateEndOutbound) matchesDate = false;

      return matchesSearch && matchesStatus && matchesClient && matchesDate;
    });
  }, [outboundLogs, searchOutbound, statusFilterOutbound, clientFilterOutbound, dateStartOutbound, dateEndOutbound]);

  // Outbound KPI aggregates
  const outboundStats = useMemo(() => {
    let totalSent = 0;
    const clientIds = new Set<string>();

    filteredOutbound.forEach((item) => {
      totalSent += Number(item.amount) || 0;
      if (item.clientId) clientIds.add(item.clientId);
    });

    return {
      totalSent,
      count: filteredOutbound.length,
      clientsCount: clientIds.size,
      avgSent: filteredOutbound.length > 0 ? totalSent / filteredOutbound.length : 0,
    };
  }, [filteredOutbound]);

  // Aggregate KPI metrics based on filtered transactions or full ledger
  const {
    totalGrossAmount,
    totalNetAmount,
    totalAmountNeedToPayClients,
    totalAmountDisbursed,
    totalAmountOursAfterDeduction,
    totalThirdPartyCommission,
  } = useMemo(() => {
    // If client filter, date filter, or search is active, calculate for that subset, else all salesLogs
    const isFiltered = clientFilter !== "ALL" || Boolean(dateStart) || Boolean(dateEnd) || search.trim() !== "" || payoutFilter !== "ALL";
    const targetLogs = isFiltered ? filtered : salesLogs;

    let grossTotal = 0;
    let netTotal = 0;
    let payToClientsDue = 0;
    let disbursedTotal = 0;
    let oursTotal = 0;
    let thirdPartyTotal = 0;

    targetLogs.forEach((item) => {
      const gross = Number(item.amount) || 0;
      const fee = Number(item.additionalFee) || 0;

      if (item.direction === "Received") {
        grossTotal += gross;
        netTotal += Math.max(0, gross - fee);

        const client = clients.find(
          (c) =>
            c.id === item.clientId ||
            (c.clientCode && c.clientCode.toLowerCase() === (item.clientId || "").toLowerCase()) ||
            c.name.toLowerCase() === (item.clientName || "").toLowerCase() ||
            (c.clientCode && c.clientCode.toLowerCase() === (item.clientName || "").toLowerCase())
        );

        const comm = calculateCommissionAndPayout(item, client);
        const isPaid = paidTxnIds.includes(item.id);
        const isDeposited = item.depositedStatus === "Deposited";

        if (isPaid) {
          disbursedTotal += comm.clientPayout;
        } else if (isDeposited) {
          payToClientsDue += comm.clientPayout;
        }

        if (isDeposited || isPaid) {
          oursTotal += comm.ourCommissionAmount;
          thirdPartyTotal += comm.thirdPartyCommissionAmount;
        }
      } else if (item.direction === "Sent") {
        disbursedTotal += gross;
        payToClientsDue = Math.max(0, payToClientsDue - gross);
      }
    });

    // Also factor in opening / closing balances for registered clients:
    if (clientFilter !== "ALL") {
      const selectedClient = clients.find((c) => c.id === clientFilter);
      if (selectedClient && Number(selectedClient.previousBalance) > 0) {
        const prevBalId = `PREV-BAL-${selectedClient.id}`;
        const isPrevPaid = paidTxnIds.includes(prevBalId);
        if (isPrevPaid) {
          disbursedTotal += Number(selectedClient.previousBalance);
        } else {
          payToClientsDue += Number(selectedClient.previousBalance);
        }
      }
    } else {
      // Across all clients
      clients.forEach((c) => {
        if (Number(c.previousBalance) > 0) {
          const prevBalId = `PREV-BAL-${c.id}`;
          const isPrevPaid = paidTxnIds.includes(prevBalId);
          if (isPrevPaid) {
            disbursedTotal += Number(c.previousBalance);
          } else {
            payToClientsDue += Number(c.previousBalance);
          }
        }
      });
    }

    // Also factor in custom disbursements
    const activeCustomPayouts = payoutRecords.filter((p) => {
      const isCustom = String(p.salesLogId).startsWith("DISBURSE-") || String(p.salesLogId).startsWith("CUSTOM-");
      if (!isCustom) return false;
      if (clientFilter !== "ALL") return p.clientId === clientFilter;
      return true;
    });

    activeCustomPayouts.forEach((cp) => {
      const cpAmt = Number(cp.clientPayout) || 0;
      if (cp.isPaid) {
        disbursedTotal += cpAmt;
        payToClientsDue = Math.max(0, payToClientsDue - cpAmt);
      }
    });

    return {
      totalGrossAmount: grossTotal,
      totalNetAmount: netTotal,
      totalAmountNeedToPayClients: payToClientsDue,
      totalAmountDisbursed: disbursedTotal,
      totalAmountOursAfterDeduction: oursTotal,
      totalThirdPartyCommission: thirdPartyTotal,
    };
  }, [salesLogs, filtered, clients, clientFilter, dateStart, dateEnd, search, paidTxnIds, payoutFilter, payoutRecords]);

  // Check if Two-Party Commission is active in sales log
  const isTwoPartySalesLog = useMemo(() => {
    if (clientFilter !== "ALL") {
      const selected = clients.find((c) => c.id === clientFilter);
      if (selected) {
        const is2p = selected.commissionStructure === "TWO_PARTY";
        const tpPct = parseFloat(String(selected.thirdPartyCommissionPercent || "0").replace("%", "")) || 0;
        return is2p || tpPct > 0;
      }
    }
    return totalThirdPartyCommission > 0;
  }, [clientFilter, clients, totalThirdPartyCommission]);

  const togglePayoutStatus = (txnId: string) => {
    const matchedTxn = salesLogs.find((t) => t.id === txnId);
    const isPaid = paidTxnIds.includes(txnId);
    if (!isPaid && matchedTxn?.direction !== "Sent" && matchedTxn?.depositedStatus !== "Deposited") {
      showAlert(`Cannot disburse payout: Transaction "${matchedTxn?.voucherNumber || txnId}" must be marked as "Deposited" first.`);
      return;
    }
    const willBePaid = !isPaid;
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

    const grossAmt = Number(matchedTxn?.amount) || 0;
    const feeAmt = Number(matchedTxn?.additionalFee) || 0;

    fetch("/api/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        salesLogId: txnId,
        clientId: matchedTxn?.clientId,
        grossAmount: grossAmt,
        merchantFee: feeAmt,
        clientPayout: grossAmt - feeAmt,
        isPaid: willBePaid,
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

    const ruleName = refundingCommission?.refundCalculation?.methodName || "Policy";
    showAlert(`Voucher "${refundingItem.voucherNumber || refundingItem.id}" marked REFUNDED (${ruleName})`);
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

  // Handle adding an outbound transaction directly to the client ledger
  const handleAddOutboundToLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outboundForm.clientId) {
      alert("Please search and select a registered client first.");
      return;
    }
    const amt = parseFloat(outboundForm.amount);
    if (!amt || amt <= 0) {
      alert("Please enter a valid outbound amount greater than 0.");
      return;
    }

    const matchedClient = clients.find((c) => c.id === outboundForm.clientId);
    const clientName = matchedClient ? matchedClient.name : outboundForm.clientName || "Client";
    const vch = outboundForm.voucherNumber.trim() || generateVoucherNumber();
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);

    const matchedProc = processors.find((p) => p.id === outboundForm.paymentProcessorId);
    const matchedPm = paymentMethods.find((p) => p.id === outboundForm.paymentMethodId);
    const matchedPout = payoutMethods.find((p) => p.id === outboundForm.payoutMethodId);
    const matchedBank = banks.find((b) => b.id === outboundForm.bankId);

    const newTxn: SalesLog = {
      id: `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`,
      voucherNumber: vch,
      transactionDate: outboundForm.transactionDate || new Date().toISOString().split("T")[0],
      direction: "Sent",
      clientId: outboundForm.clientId,
      clientName: clientName,
      customerName: outboundForm.customerName.trim() || "Client Payout",
      amount: amt,
      additionalFee: 0,
      reservePercent: "0%",
      reserveAmount: 0,
      paymentProcessorId: outboundForm.paymentProcessorId || "",
      paymentProcessorName: matchedProc ? matchedProc.name : "",
      paymentMethodId: outboundForm.paymentMethodId || "",
      paymentMethodName: matchedPm ? matchedPm.name : "",
      payoutMethodId: outboundForm.payoutMethodId || "",
      payoutMethodName: matchedPout ? matchedPout.name : "Direct Wire Transfer",
      bankId: outboundForm.bankId || "",
      bankName: matchedBank ? matchedBank.bankName : "",
      status: "Captured",
      notes: outboundForm.description.trim() || "Outbound payout disbursement",
      createdBy: user?.name || "Administrator",
      createdAt: nowStr,
      updatedAt: nowStr,
    };

    setSalesLogs((prev) => [newTxn, ...prev]);

    try {
      await fetch("/api/sales-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTxn),
      });
      window.dispatchEvent(new Event("erp_mysql_synced"));
      showAlert(`Outbound voucher "${vch}" ($${amt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) recorded and added to ${clientName}'s ledger!`);
    } catch (err) {
      console.error("Error creating outbound transaction:", err);
      showAlert(`Added outbound voucher "${vch}" locally`);
    }

    setOutboundForm({
      clientId: outboundForm.clientId,
      clientName: clientName,
      transactionDate: new Date().toISOString().split("T")[0],
      description: "",
      amount: "",
      customerName: "",
      voucherNumber: generateVoucherNumber(),
      paymentProcessorId: "",
      paymentProcessorName: "",
      paymentMethodId: "",
      paymentMethodName: "",
      payoutMethodId: "",
      payoutMethodName: "",
      bankId: "",
      bankName: "",
    });
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    const defaultClient = clients[0];
    const defaultProc = processors[0];
    const defaultPm = paymentMethods[0];
    const defaultBank = banks[0];
    const defaultAmt = 5000;
    const defaultPct = "2.50";
    const defaultFee = Number(((defaultAmt * 2.5) / 100).toFixed(2));

    setMerchantFeePercent(defaultPct);
    setFormData({
      voucherNumber: generateVoucherNumber(),
      transactionDate: new Date().toISOString().split("T")[0],
      direction: "Received",
      clientId: defaultClient?.id || "",
      clientName: defaultClient?.name || "",
      customerName: "",
      amount: defaultAmt,
      additionalFee: defaultFee,
      reservePercent: defaultClient?.reservePercent || "5.0%",
      commissionPercent: defaultClient?.commissionPercent || "10.0%",
      commissionStructure: ((defaultClient?.commissionStructure as any) || "ONE_PARTY") as "ONE_PARTY" | "TWO_PARTY",
      thirdPartyCommissionPercent: defaultClient?.thirdPartyCommissionPercent || "0%",
      thirdPartyName: defaultClient?.thirdPartyName || "",
      paymentProcessorId: defaultProc?.id || "",
      paymentProcessorName: defaultProc?.name || "",
      externalReference: `EXT-REF-${Math.floor(100000 + Math.random() * 900000)}`,
      paymentMethodId: defaultPm?.id || "pm-1",
      paymentMethodName: defaultPm?.name || "ACH",
      payoutMethodId: "",
      payoutMethodName: "",
      bankId: defaultBank?.id || "",
      bankName: defaultBank?.bankName || "",
      status: "Captured",
      depositedStatus: "",
      notes: "Settlement capture processed via console",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: SalesLog) => {
    setEditingItem(item);
    const itemAmt = Number(item.amount) || 0;
    const itemFee = Number(item.additionalFee) || 0;
    const calcPct = itemAmt > 0 ? ((itemFee / itemAmt) * 100).toFixed(2) : "0.00";
    setMerchantFeePercent(calcPct);

    setFormData({
      voucherNumber: item.voucherNumber || item.id,
      transactionDate: item.transactionDate,
      direction: item.direction,
      clientId: item.clientId || "",
      clientName: item.clientName || "",
      customerName: item.customerName || "",
      amount: itemAmt,
      additionalFee: itemFee,
      reservePercent: item.reservePercent || "5.0%",
      commissionPercent: item.commissionPercent || "10.0%",
      commissionStructure: ((item.commissionStructure as any) || "ONE_PARTY") as "ONE_PARTY" | "TWO_PARTY",
      thirdPartyCommissionPercent: item.thirdPartyCommissionPercent || "0%",
      thirdPartyName: item.thirdPartyName || "",
      paymentProcessorId: item.paymentProcessorId || "",
      paymentProcessorName: item.paymentProcessorName || "",
      externalReference: item.externalReference || "",
      paymentMethodId: item.paymentMethodId || "",
      paymentMethodName: item.paymentMethodName || "",
      payoutMethodId: item.payoutMethodId || "",
      payoutMethodName: item.payoutMethodName || "",
      bankId: item.bankId || "",
      bankName: item.bankName || "",
      status: item.status,
      depositedStatus: (item.depositedStatus || "") as "" | "Deposited" | "Hold",
      notes: item.notes || "",
    });
    setIsModalOpen(true);
  };

  const handleUpdateDepositedStatus = async (item: SalesLog, newStatus: "" | "Deposited" | "Hold") => {
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const updatedTxn: SalesLog = {
      ...item,
      depositedStatus: newStatus || null,
      updatedAt: nowStr,
    };

    setSalesLogs((prev) =>
      prev.map((t) => (t.id === item.id ? updatedTxn : t))
    );

    try {
      await fetch("/api/sales-log", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTxn),
      });
      window.dispatchEvent(new Event("erp_mysql_synced"));
      showAlert(
        `Updated "${item.voucherNumber || item.id}" to: ${newStatus || "Unselected"}${
          newStatus === "Deposited" ? " (Now visible on Payout tab)" : " (Hidden from Payout tab)"
        }`
      );
    } catch (e) {
      console.error("Failed to update deposited status in MySQL:", e);
      showAlert(`Failed to update deposited status in MySQL`);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount) return;

    const matchedClient = clients.find((c) => c.id === formData.clientId);
    const clientName = matchedClient ? matchedClient.name : formData.clientName;

    const matchedProc = processors.find((p) => p.id === formData.paymentProcessorId);
    const procName = matchedProc ? matchedProc.name : formData.paymentProcessorName;

    const matchedBank = banks.find((b) => b.id === formData.bankId);
    const bankName = matchedBank ? matchedBank.bankName : formData.bankName;

    const matchedPm = paymentMethods.find((p) => p.id === formData.paymentMethodId);
    const pmName = matchedPm ? matchedPm.name : formData.paymentMethodName;

    const matchedPout = payoutMethods.find((p) => p.id === formData.payoutMethodId);
    const poutName = matchedPout ? matchedPout.name : formData.payoutMethodName;

    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);

    const isOutbound = formData.direction === "Sent" || editingItem?.direction === "Sent";

    // If client bears merchant fee, reserve amount is calculated from the net (Gross - Merchant Fee)
    const feesBear = matchedClient?.feesBear === "No" ? "No" : "Yes";
    const grossAmt = Number(formData.amount) || 0;
    const feeAmt = isOutbound ? 0 : Number(formData.additionalFee) || 0;
    const resPct = isOutbound ? 0 : parseFloat(String(formData.reservePercent || matchedClient?.reservePercent || "0").replace("%", "")) || 0;
    const reserveBase = feesBear === "Yes" ? Math.max(0, grossAmt - feeAmt) : grossAmt;
    const calcReserveAmount = isOutbound ? 0 : Number(((reserveBase * resPct) / 100).toFixed(2));

    if (editingItem) {
      const updatedTxn: SalesLog = {
        ...editingItem,
        ...formData,
        direction: (isOutbound ? "Sent" : formData.direction) as "Received" | "Sent",
        additionalFee: feeAmt,
        clientName,
        paymentProcessorName: procName,
        bankName,
        paymentMethodName: pmName,
        payoutMethodName: poutName,
        reserveAmount: calcReserveAmount,
        depositedStatus: formData.depositedStatus || null,
        releaseStatus: editingItem.releaseStatus || "Unreleased",
        updatedAt: nowStr,
      };
      setSalesLogs((prev) =>
        prev.map((item) => (item.id === editingItem.id ? updatedTxn : item))
      );
      fetch("/api/sales-log", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTxn),
      }).catch((e) => console.error("MySQL PUT error:", e));
      showAlert(`Updated transaction "${formData.voucherNumber}" in MySQL`);
    } else {
      const newTxn: SalesLog = {
        id: `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(
          1000 + Math.random() * 9000
        )}`,
        ...formData,
        direction: (isOutbound ? "Sent" : formData.direction) as "Received" | "Sent",
        additionalFee: feeAmt,
        clientName,
        paymentProcessorName: procName,
        bankName,
        paymentMethodName: pmName,
        payoutMethodName: poutName,
        reserveAmount: calcReserveAmount,
        depositedStatus: formData.depositedStatus || null,
        releaseStatus: "Unreleased",
        createdBy: user?.name || "Administrator",
        createdAt: nowStr,
        updatedAt: nowStr,
      };
      setSalesLogs((prev) => [newTxn, ...prev]);
      fetch("/api/sales-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTxn),
      }).catch((e) => console.error("MySQL POST error:", e));
      showAlert(`Created transaction "${newTxn.voucherNumber}" in MySQL`);
    }
    window.dispatchEvent(new Event("erp_mysql_synced"));
    setIsModalOpen(false);
  };

  const handleDelete = (item: SalesLog) => {
    requestDelete({
      entityLabel: "Sales Transaction",
      itemName: item.voucherNumber || item.id,
      endpoint: "/api/sales-log",
      id: item.id,
      onSuccess: () => {
        setSalesLogs((prev) => prev.filter((i) => i.id !== item.id));
        showAlert(`Deleted transaction "${item.voucherNumber || item.id}" from MySQL`);
      },
    });
  };

  const exportCSV = () => {
    if (activeTab === "outbound") {
      const headers = [
        "Voucher #",
        "Transaction ID",
        "Date",
        "Client",
        "Customer / Beneficiary",
        "Description",
        "Amount",
        "Disbursement Rail",
        "Status",
        "Created At",
      ];
      const rows = filteredOutbound.map((t) => [
        `"${t.voucherNumber || ""}"`,
        `"${t.id}"`,
        `"${t.transactionDate}"`,
        `"${(t.clientName || "").replace(/"/g, '""')}"`,
        `"${(t.customerName || "").replace(/"/g, '""')}"`,
        `"${(t.notes || "").replace(/"/g, '""')}"`,
        t.amount,
        `"${(t.payoutMethodName || t.paymentMethodName || "Direct Wire").replace(/"/g, '""')}"`,
        `"${t.status}"`,
        `"${t.createdAt}"`,
      ]);
      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `CoreERP_Outbound_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const headers = [
      "Voucher #",
      "Transaction ID",
      "Tx Date",
      "Client",
      "Customer",
      "Gross Amount",
      "Merchant Fee",
      "Net Receivable",
      "Processor",
      "Method",
      "Status",
      "External Ref",
      "Created At",
    ];
    const rows = filtered.map((t) => [
      `"${t.voucherNumber || ""}"`,
      `"${t.id}"`,
      `"${t.transactionDate}"`,
      `"${t.clientName || ""}"`,
      `"${t.customerName || ""}"`,
      t.amount,
      t.additionalFee,
      Math.max(0, Number(t.amount || 0) - Number(t.additionalFee || 0)).toFixed(2),
      `"${t.paymentProcessorName || ""}"`,
      `"${t.paymentMethodName || ""}"`,
      `"${t.status}"`,
      `"${t.externalReference || ""}"`,
      `"${t.createdAt}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CoreERP_Sales_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!mounted) return null;

  if (!canView("SALES_LOG")) {
    return (
      <div className="bg-canvas border border-ink-border rounded-xl p-10 max-w-lg mx-auto text-center shadow-sm my-12">
        <div className="w-12 h-12 rounded-xl bg-canvas-subtle text-ink-muted flex items-center justify-center mx-auto mb-3 border border-ink-border">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-ink uppercase tracking-wider">Access Restricted</h3>
        <p className="text-xs text-ink-muted mt-1">
          Your role does not have authorization to view the financial sales log ledger.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {alertNotice && (
        <div className="fixed top-6 right-8 z-50 bg-ink text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center space-x-2 text-xs font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-brand" />
          <span>{alertNotice}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink-border">
        <div>
          <div className="flex items-center space-x-2">
            <Receipt className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Sales & Payments</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Operational double-entry transaction record, settlement vouchers and commission clearance.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={exportCSV}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {canEdit("SALES_LOG") ? (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Transaction</span>
            </button>
          ) : (
            <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-canvas-subtle text-ink-muted border border-ink-border">
              Read-Only Mode
            </span>
          )}
        </div>
      </div>

      {/* Navigation Tabs: Inbound vs Outbound */}
      <div className="flex items-center space-x-2 border-b border-ink-border pb-1">
        <button
          onClick={() => setActiveTab("inbound")}
          className={`flex items-center space-x-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
            activeTab === "inbound"
              ? "bg-brand text-white shadow-xs"
              : "bg-canvas-subtle text-ink-muted hover:text-ink hover:bg-canvas border border-ink-border"
          }`}
        >
          <ArrowDownLeft className="w-3.5 h-3.5" />
          <span>Inbound Transactions</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
              activeTab === "inbound"
                ? "bg-white/25 text-white"
                : "bg-canvas text-ink-muted border border-ink-border"
            }`}
          >
            {inboundCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("outbound")}
          className={`flex items-center space-x-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
            activeTab === "outbound"
              ? "bg-purple-600 text-white shadow-xs"
              : "bg-canvas-subtle text-ink-muted hover:text-ink hover:bg-canvas border border-ink-border"
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>Outbound Transactions</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
              activeTab === "outbound"
                ? "bg-white/25 text-white"
                : "bg-canvas text-ink-muted border border-ink-border"
            }`}
          >
            {outboundCount}
          </span>
        </button>
      </div>

      {activeTab === "inbound" && (
        <>
          {/* Metric Cards */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${isTwoPartySalesLog ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-3`}>
        {/* TOTAL GROSS AMOUNT */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
              TOTAL GROSS AMOUNT
            </span>
            <span className="text-xl sm:text-2xl font-mono font-bold text-ink block mt-1.5">
              ${totalGrossAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
            Total Inbound Processed
          </span>
        </div>

        {/* TOTAL NET AMOUNT */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
              TOTAL NET AMOUNT
            </span>
            <span className="text-xl sm:text-2xl font-mono font-bold text-blue-600 block mt-1.5">
              ${totalNetAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
            Gross less gateway fees
          </span>
        </div>

        {/* CLIENT PAYOUT BALANCE */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
              CLIENT PAYOUT BALANCE
            </span>
            <span className="text-xl sm:text-2xl font-mono font-bold text-purple-600 block mt-1.5">
              ${totalAmountNeedToPayClients.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
            {totalAmountDisbursed > 0
              ? `Unpaid balance (${totalAmountDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2 })} disbursed)`
              : "Unpaid settlement balance owed to clients"}
          </span>
        </div>

        {/* NET IN-HOUSE PROFIT */}
        <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
              REVENUE (FOUNDAPAY)
            </span>
            <span className="text-xl sm:text-2xl font-mono font-bold text-emerald-600 block mt-1.5">
              ${totalAmountOursAfterDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
            Platform revenue retained
          </span>
        </div>

        {/* THIRD PARTY COMMISSION */}
        {isTwoPartySalesLog && (
          <div className="bg-canvas border border-indigo-200 rounded-xl p-4 shadow-xs flex flex-col justify-between bg-indigo-50/20">
            <div>
              <span className="text-[10px] sm:text-[11px] font-bold text-indigo-700 uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
                THIRD PARTY COMMISSION
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-indigo-700 block mt-1.5">
                ${totalThirdPartyCommission.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-indigo-600 block mt-1.5 font-medium">
              Allocated agent commission
            </span>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-canvas p-3.5 rounded-xl border border-ink-border shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search voucher #, client name, external reference, notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
            />
          </div>
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
            >
              <option value="ALL">Status: All</option>
              <option value="Captured">Captured</option>
              <option value="Pending">Pending</option>
              <option value="Hold">On Hold</option>
              <option value="Refunded">Refunded</option>
              <option value="Chargeback">Chargeback</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-ink-border text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-52">
              <ClientSearchSelector
                clients={clients}
                selectedClientId={clientFilter}
                onSelect={(selected) => setClientFilter(selected ? selected.id : "ALL")}
                includeAllOption={true}
                allOptionLabel="All Clients"
                placeholder="Filter: All Clients"
                allowClear={false}
              />
            </div>
            <select
              value={procFilter}
              onChange={(e) => setProcFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
            >
              <option value="ALL">All Processors</option>
              {processors.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={payoutFilter}
              onChange={(e) => setPayoutFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
            >
              <option value="ALL">Payouts: All</option>
              <option value="DUE">Payouts: Due (Unpaid)</option>
              <option value="PAID">Payouts: Disbursed (Paid)</option>
            </select>

            <select
              value={depositedFilter}
              onChange={(e) => setDepositedFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
            >
              <option value="ALL">Deposited: All</option>
              <option value="Deposited">Deposited Only</option>
              <option value="Hold">On Hold Only</option>
              <option value="UNSELECTED">Unselected (Not Deposited)</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 text-ink-muted">
              <Calendar className="w-3.5 h-3.5" />
              <span>Dates:</span>
            </div>
            <input
              type="date"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              className="text-xs px-2 py-1 rounded border border-ink-border bg-canvas-subtle font-mono text-ink"
            />
            <span>to</span>
            <input
              type="date"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              className="text-xs px-2 py-1 rounded border border-ink-border bg-canvas-subtle font-mono text-ink"
            />
            {(dateStart || dateEnd) && (
              <button
                onClick={() => {
                  setDateStart("");
                  setDateEnd("");
                }}
                className="text-[11px] font-bold text-ink-muted hover:text-ink px-1.5 py-0.5 rounded"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Voucher / TXN ID</th>
                <th className="py-3 px-4">Tx Date</th>
                <th className="py-3 px-4">Client / Counterparty</th>
                <th className="py-3 px-4">Processor / Method</th>
                <th className="py-3 px-4">Gross Amount</th>
                <th className="py-3 px-4">Merchant Fee</th>
                <th className="py-3 px-4">Net Receivable</th>
                <th className="py-3 px-4">Deposited?</th>
                <th className="py-3 px-4">Status / Payout</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-ink-muted text-xs">
                    No transactions found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-canvas-subtle/60 transition">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-ink">{item.voucherNumber || item.id}</div>
                      <div className="text-[10px] text-ink-muted font-mono">{item.id}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted">{item.transactionDate}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-ink">{item.clientName || "Direct / Standalone"}</div>
                      {item.customerName && (
                        <div className="text-[11px] text-ink-muted">{item.customerName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-ink font-medium">{item.paymentProcessorName || "Direct"}</div>
                      <div className="text-[10px] text-ink-muted">
                        {item.paymentMethodName || "Standard"}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-ink">
                      ${item.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <div className="text-ink font-semibold">
                        ${(item.additionalFee || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </div>
                      {Number(item.amount) > 0 && (
                        <div className="text-[10px] text-blue-600 font-bold">
                          {((Number(item.additionalFee || 0) / Number(item.amount)) * 100).toFixed(2)}%
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                      ${Math.max(0, Number(item.amount || 0) - Number(item.additionalFee || 0)).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={item.depositedStatus || ""}
                        onChange={(e) => handleUpdateDepositedStatus(item, e.target.value as any)}
                        disabled={paidTxnIds.includes(item.id)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition focus:outline-none focus:ring-1 focus:ring-brand cursor-pointer ${
                          item.depositedStatus === "Deposited"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-bold"
                            : item.depositedStatus === "Hold"
                            ? "bg-amber-50 text-amber-800 border-amber-300 font-bold"
                            : "bg-canvas-subtle text-ink-muted border-ink-border italic"
                        }`}
                        title={
                          paidTxnIds.includes(item.id)
                            ? "Payout already sent to client (Locked)"
                            : "Select 'Deposited' to display on Payout tab"
                        }
                      >
                        <option value="">-- Select --</option>
                        <option value="Deposited">Deposited</option>
                        <option value="Hold">Hold</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.status === "Captured"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : item.status === "Hold"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : item.status === "Pending"
                              ? "bg-slate-100 text-slate-700 border border-slate-200"
                              : item.status === "Refunded"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : "bg-red-50 text-red-700 border border-red-200"
                          }`}
                        >
                          {item.status}
                        </span>
                        {paidTxnIds.includes(item.id) ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            PAYOUT SENT
                          </span>
                        ) : item.depositedStatus === "Deposited" ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            PAYOUT DUE
                          </span>
                        ) : item.depositedStatus === "Hold" ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 border border-zinc-200 inline-flex items-center gap-1 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                            ON HOLD
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 inline-flex items-center gap-1 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                            NOT DEPOSITED
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      {canEdit("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => togglePayoutStatus(item.id)}
                          className={`p-1 rounded transition ${
                            paidTxnIds.includes(item.id)
                              ? "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                              : "text-ink-muted hover:text-brand hover:bg-brand-light"
                          }`}
                          title={paidTxnIds.includes(item.id) ? "Payout Disbursed (Click to mark unpaid)" : "Payout Due (Click to mark disbursed)"}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setViewingItem(item)}
                        className="p-1 text-ink-muted hover:text-brand hover:bg-brand-light rounded transition"
                        title="View Voucher Record"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {canEdit("SALES_LOG") && (
                        <button
                          disabled={paidTxnIds.includes(item.id) && item.status !== "Refunded"}
                          onClick={() => {
                            setRefundNotes(item.status === "Refunded" ? item.notes : "Customer requested refund / settlement reversal");
                            setRefundingItem(item);
                          }}
                          className={`p-1 rounded transition ${
                            item.status === "Refunded"
                              ? "text-purple-700 bg-purple-100 hover:bg-purple-200"
                              : paidTxnIds.includes(item.id)
                              ? "text-zinc-300 cursor-not-allowed opacity-40 hover:bg-transparent"
                              : "text-ink-muted hover:text-purple-600 hover:bg-purple-50"
                          }`}
                          title={
                            paidTxnIds.includes(item.id) && item.status !== "Refunded"
                              ? "Refund Blocked: Payout has already been sent to client"
                              : item.status === "Refunded"
                              ? "View Refund Policy & Recovery"
                              : "Process Refund (Apply Client Policy)"
                          }
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canEdit("SALES_LOG") && (
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                          title="Edit Transaction"
                        >
                          <Pen className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete("SALES_LOG") && (
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete Transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Outbound Tab Content */}
      {activeTab === "outbound" && (
        <div className="space-y-6">
          {/* 1. Outbound Creation Panel (Requested: Client Search, Date, Description, Amount, Customer Name, Auto-generate ID, Add to Client Ledger) */}
          <div className="bg-canvas border-2 border-purple-200/90 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-purple-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-ink uppercase tracking-wider">
                    Create Outbound Transaction (Client Disbursement)
                  </h2>
                  <p className="text-[11px] text-ink-muted">
                    Record client payout disbursement, vendor remittance or settlement debit directly into the client ledger.
                  </p>
                </div>
              </div>
              {selectedOutboundClient && (
                <div className="text-xs font-medium bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-200 text-purple-900 flex items-center gap-1.5">
                  <span>Selected: <strong>{selectedOutboundClient.name}</strong></span>
                  <span className="text-purple-400">•</span>
                  <Link
                    href="/main-accounts/payouts"
                    className="font-bold underline text-purple-700 hover:text-purple-900"
                  >
                    View Payout Ledger
                  </Link>
                </div>
              )}
            </div>

            <form onSubmit={handleAddOutboundToLedger} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {/* 1. Client Search */}
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    1. Registered Client <span className="text-[10px] text-purple-700 font-semibold">(Search by name or code)</span> *
                  </label>
                  <ClientSearchSelector
                    clients={clients}
                    selectedClientId={outboundForm.clientId}
                    onSelect={(c) => {
                      setOutboundForm((prev) => ({
                        ...prev,
                        clientId: c ? c.id : "",
                        clientName: c ? c.name : "",
                      }));
                    }}
                    placeholder="-- Search client name or code --"
                    allowClear={true}
                  />
                </div>

                {/* 2. Transaction Date */}
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    2. Transaction Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={outboundForm.transactionDate}
                    onChange={(e) => setOutboundForm({ ...outboundForm, transactionDate: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-medium focus:outline-none focus:border-purple-600"
                  />
                </div>

                {/* 3. Description */}
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    3. Description / Memo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Weekly settlement wire, client payout disbursement..."
                    value={outboundForm.description}
                    onChange={(e) => setOutboundForm({ ...outboundForm, description: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-purple-600"
                  />
                </div>

                {/* 4. Amount */}
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    4. Outbound Amount ($) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-muted">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={outboundForm.amount}
                      onChange={(e) => setOutboundForm({ ...outboundForm, amount: e.target.value })}
                      className="w-full text-xs pl-7 pr-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-bold text-purple-700 focus:outline-none focus:border-purple-600"
                    />
                  </div>
                </div>

                {/* 5. Customer Name */}
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    5. Customer / Beneficiary Name
                  </label>
                  <input
                    type="text"
                    placeholder="Beneficiary / Payee / Recipient details"
                    value={outboundForm.customerName}
                    onChange={(e) => setOutboundForm({ ...outboundForm, customerName: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-purple-600"
                  />
                </div>

                {/* 6. Same Auto Generate Transaction ID */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-ink">
                      6. Transaction ID / Voucher # *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setOutboundForm((prev) => ({
                          ...prev,
                          voucherNumber: generateVoucherNumber(),
                        }))
                      }
                      className="text-[10px] font-bold text-purple-700 hover:text-purple-900 hover:underline flex items-center space-x-1"
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>Auto Generate</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={outboundForm.voucherNumber}
                    onChange={(e) => setOutboundForm({ ...outboundForm, voucherNumber: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-bold focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              {/* Optional disbursement channel & bank */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Disbursement Rail / Payout Method (Optional)
                  </label>
                  <select
                    value={outboundForm.payoutMethodId}
                    onChange={(e) => {
                      const pmId = e.target.value;
                      const matched = payoutMethods.find((p) => p.id === pmId);
                      setOutboundForm({
                        ...outboundForm,
                        payoutMethodId: pmId,
                        payoutMethodName: matched ? matched.name : "",
                      });
                    }}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-purple-600"
                  >
                    <option value="">-- Direct Bank Wire / Default Rail --</option>
                    {payoutMethods.map((pm) => (
                      <option key={pm.id} value={pm.id}>
                        {pm.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Remittance Bank Account (Optional)
                  </label>
                  <select
                    value={outboundForm.bankId}
                    onChange={(e) => {
                      const bId = e.target.value;
                      const matched = banks.find((b) => b.id === bId);
                      setOutboundForm({
                        ...outboundForm,
                        bankId: bId,
                        bankName: matched ? matched.bankName : "",
                      });
                    }}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-purple-600"
                  >
                    <option value="">-- Main Treasury Account --</option>
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName} ({b.accountNumberIban})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Submit / Action Row */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-purple-100">
                <div className="text-[11px] text-ink-muted">
                  {outboundForm.amount && Number(outboundForm.amount) > 0 ? (
                    <span>
                      Disbursing <strong className="text-purple-700">${Number(outboundForm.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                      {selectedOutboundClient ? ` to ${selectedOutboundClient.name}` : ""}
                    </span>
                  ) : (
                    <span>Fill the details above and click button to register debit in client ledger.</span>
                  )}
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 text-xs font-bold px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition shadow-sm"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Add in Client Ledger</span>
                </button>
              </div>
            </form>
          </div>

          {/* 2. Outbound Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* TOTAL OUTBOUND DISBURSED */}
            <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
                  TOTAL OUTBOUND DISBURSED
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-purple-700 block mt-1.5">
                  ${outboundStats.totalSent.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
                Total Outflow Debited to Clients
              </span>
            </div>

            {/* TRANSACTIONS COUNT */}
            <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
                  OUTBOUND TRANSACTIONS
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-ink block mt-1.5">
                  {outboundStats.count}
                </span>
              </div>
              <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
                Completed Remittance Vouchers
              </span>
            </div>

            {/* CLIENTS REMITTED */}
            <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
                  ACTIVE CLIENTS REMITTED
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-blue-600 block mt-1.5">
                  {outboundStats.clientsCount}
                </span>
              </div>
              <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
                Distinct Clients with Outflows
              </span>
            </div>

            {/* AVERAGE REMITTANCE */}
            <div className="bg-canvas border border-ink-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] sm:text-[11px] font-bold text-ink-muted uppercase tracking-wider block min-h-[30px] flex items-center leading-tight">
                  AVERAGE DISBURSEMENT
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-emerald-600 block mt-1.5">
                  ${outboundStats.avgSent.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <span className="text-[10px] text-ink-muted block mt-1.5 font-medium">
                Mean Outbound Ticket Size
              </span>
            </div>
          </div>

          {/* 3. Outbound Filter Toolbar */}
          <div className="bg-canvas p-3.5 rounded-xl border border-ink-border shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search outbound voucher #, client name, beneficiary, notes..."
                  value={searchOutbound}
                  onChange={(e) => setSearchOutbound(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-purple-600"
                />
              </div>
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <select
                  value={statusFilterOutbound}
                  onChange={(e) => setStatusFilterOutbound(e.target.value)}
                  className="text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-purple-600"
                >
                  <option value="ALL">Status: All</option>
                  <option value="Captured">Captured / Sent</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-ink-border text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-56">
                  <ClientSearchSelector
                    clients={clients}
                    selectedClientId={clientFilterOutbound}
                    onSelect={(selected) => setClientFilterOutbound(selected ? selected.id : "ALL")}
                    includeAllOption={true}
                    allOptionLabel="All Clients"
                    placeholder="Filter: All Clients"
                    allowClear={false}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1 text-ink-muted">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Dates:</span>
                </div>
                <input
                  type="date"
                  value={dateStartOutbound}
                  onChange={(e) => setDateStartOutbound(e.target.value)}
                  className="text-xs px-2 py-1 rounded border border-ink-border bg-canvas-subtle font-mono text-ink"
                />
                <span>to</span>
                <input
                  type="date"
                  value={dateEndOutbound}
                  onChange={(e) => setDateEndOutbound(e.target.value)}
                  className="text-xs px-2 py-1 rounded border border-ink-border bg-canvas-subtle font-mono text-ink"
                />
                {(dateStartOutbound || dateEndOutbound) && (
                  <button
                    onClick={() => {
                      setDateStartOutbound("");
                      setDateEndOutbound("");
                    }}
                    className="text-[11px] font-bold text-ink-muted hover:text-ink px-1.5 py-0.5 rounded"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4. Outbound Transactions Table */}
          <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[1100px] text-left text-xs whitespace-nowrap">
                <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4 whitespace-nowrap">Voucher / TXN ID</th>
                    <th className="py-3 px-4 whitespace-nowrap">Date</th>
                    <th className="py-3 px-4 whitespace-nowrap">Client Name</th>
                    <th className="py-3 px-4 whitespace-nowrap">Customer / Payee</th>
                    <th className="py-3 px-4 whitespace-nowrap">Description / Memo</th>
                    <th className="py-3 px-4 whitespace-nowrap">Outbound Amount</th>
                    <th className="py-3 px-4 whitespace-nowrap">Disbursement Rail</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-border">
                  {filteredOutbound.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-ink-muted text-xs">
                        No outbound transactions found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredOutbound.map((item) => (
                      <tr key={item.id} className="hover:bg-purple-50/30 transition">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center space-x-1.5 whitespace-nowrap">
                            <span className="font-mono font-bold text-ink whitespace-nowrap">{item.voucherNumber || item.id}</span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 whitespace-nowrap">
                              Outbound
                            </span>
                          </div>
                          <div className="text-[10px] text-ink-muted font-mono whitespace-nowrap">{item.id}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                          {item.transactionDate}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-ink whitespace-nowrap">{item.clientName || "Direct Client"}</div>
                          {item.clientId && (
                            <div className="text-[10px] text-ink-muted font-mono whitespace-nowrap">{item.clientId}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-ink font-medium whitespace-nowrap">{item.customerName || "—"}</div>
                        </td>
                        <td className="py-3.5 px-4 max-w-[260px] whitespace-nowrap truncate" title={item.notes || ""}>
                          <div className="text-ink truncate max-w-[260px]">{item.notes || "Outbound payout disbursement"}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-purple-700 whitespace-nowrap">
                          -${item.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          <span className="block text-[9px] text-purple-500 font-sans font-normal whitespace-nowrap">Disbursed</span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
                            {item.payoutMethodName || item.paymentMethodName || "Direct Wire"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                              item.status === "Captured"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => setViewingItem(item)}
                            className="p-1 text-ink-muted hover:text-brand hover:bg-brand-light rounded transition"
                            title="View Voucher Record"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit("SALES_LOG") && (
                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="p-1 text-ink-muted hover:text-brand hover:bg-brand-light rounded transition"
                              title="Edit Outbound Transaction"
                            >
                              <Pen className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete("SALES_LOG") && (
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                              title="Delete Transaction"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* Add / Edit Transaction Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
                {editingItem?.direction === "Sent"
                  ? "Edit Outbound Transaction Voucher"
                  : editingItem
                  ? "Edit Transaction Voucher"
                  : "Create Transaction Voucher"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-ink">Voucher Number</label>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, voucherNumber: generateVoucherNumber() })}
                      className="text-[10px] font-bold text-brand hover:underline"
                    >
                      Auto Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.voucherNumber}
                    onChange={(e) => setFormData({ ...formData, voucherNumber: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Transaction Date</label>
                  <input
                    type="date"
                    required
                    value={formData.transactionDate}
                    onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Registered Client <span className="text-[10px] text-ink-muted font-normal">(Search by name or code)</span>
                  </label>
                  <ClientSearchSelector
                    clients={clients}
                    selectedClientId={formData.clientId}
                    onSelect={(selected) => {
                      setFormData({
                        ...formData,
                        clientId: selected ? selected.id : "",
                        clientName: selected ? selected.name : "",
                        reservePercent: selected?.reservePercent || "5.0%",
                        commissionPercent: selected?.commissionPercent || "10.0%",
                        commissionStructure: ((selected?.commissionStructure as any) || "ONE_PARTY") as "ONE_PARTY" | "TWO_PARTY",
                        thirdPartyCommissionPercent: selected?.thirdPartyCommissionPercent || "0%",
                        thirdPartyName: selected?.thirdPartyName || "",
                      });
                    }}
                    placeholder="-- Search & Select Client --"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Customer / Payer Name</label>
                  <input
                    type="text"
                    placeholder="End customer / payer details"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {formData.direction === "Sent" || editingItem?.direction === "Sent" ? (
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Outbound Amount ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-muted">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0, additionalFee: 0 })}
                      className="w-full text-xs pl-7 pr-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-bold text-purple-700 focus:outline-none focus:border-purple-600"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-ink mb-1">Gross Amount ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={formData.amount}
                        onChange={(e) => {
                          const newAmt = parseFloat(e.target.value) || 0;
                          const pct = parseFloat(merchantFeePercent) || 0;
                          const calcFee = Number(((newAmt * pct) / 100).toFixed(2));
                          setFormData({ ...formData, amount: newAmt, additionalFee: calcFee });
                        }}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-bold focus:outline-none focus:border-brand"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-ink">Merchant Fee (%)</label>
                        <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          Fee: ${Number(formData.additionalFee || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          required
                          placeholder="e.g. 2.50 or 4.64"
                          value={merchantFeePercent}
                          onChange={(e) => {
                            const newPct = e.target.value;
                            setMerchantFeePercent(newPct);
                            const pctNum = parseFloat(newPct) || 0;
                            const grossNum = Number(formData.amount) || 0;
                            const calcFee = Number(((grossNum * pctNum) / 100).toFixed(2));
                            setFormData((prev) => ({ ...prev, additionalFee: calcFee }));
                          }}
                          className="w-full text-xs pl-3 pr-8 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono font-bold focus:outline-none focus:border-brand"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-muted pointer-events-none">
                          %
                        </span>
                      </div>
                      <p className="text-[10px] text-ink-muted mt-1">
                        Amount is auto-calculated ({parseFloat(merchantFeePercent) || 0}% of ${Number(formData.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} = <strong className="text-blue-700">${Number(formData.additionalFee || 0).toFixed(2)}</strong>).
                      </p>
                    </div>
                  </div>

                  {/* Net Receivable Banner */}
                  <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                        Net Receivable (Gross − Merchant Fee)
                      </div>
                      <div className="text-[11px] text-emerald-700">
                        Base used for revenue &amp; client reserve calculations
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-mono font-bold text-emerald-900">
                        ${Math.max(0, (Number(formData.amount) || 0) - (Number(formData.additionalFee) || 0)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Payment Processor</label>
                  <select
                    value={formData.paymentProcessorId}
                    onChange={(e) => setFormData({ ...formData, paymentProcessorId: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  >
                    <option value="">-- Direct Bank Transfer / None --</option>
                    {processors.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Payment Method</label>
                  <select
                    value={formData.paymentMethodId}
                    onChange={(e) => setFormData({ ...formData, paymentMethodId: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  >
                    {paymentMethods.map((pm) => (
                      <option key={pm.id} value={pm.id}>
                        {pm.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">External Payment Reference</label>
                  <input
                    type="text"
                    placeholder="STRIPE-PI-8920194"
                    value={formData.externalReference}
                    onChange={(e) => setFormData({ ...formData, externalReference: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Transaction Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  >
                    <option value="Captured">Captured</option>
                    <option value="Pending">Pending</option>
                    <option value="Hold">On Hold</option>
                    <option value="Refunded">Refunded</option>
                    <option value="Chargeback">Chargeback</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">
                  Deposited? <span className="text-[11px] font-normal text-ink-muted">(Required for Payout tab)</span>
                </label>
                <select
                  value={formData.depositedStatus || ""}
                  onChange={(e) => setFormData({ ...formData, depositedStatus: e.target.value as any })}
                  className={`w-full text-xs px-3 py-2 rounded-lg border transition focus:outline-none focus:border-brand ${
                    formData.depositedStatus === "Deposited"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-bold"
                      : formData.depositedStatus === "Hold"
                      ? "bg-amber-50 text-amber-800 border-amber-300 font-bold"
                      : "bg-canvas-subtle text-ink-muted border-ink-border"
                  }`}
                >
                  <option value="">-- Select (Unselected) --</option>
                  <option value="Deposited">Deposited</option>
                  <option value="Hold">Hold</option>
                </select>
                <p className="text-[10px] text-ink-muted mt-1">
                  Newly created transactions are unselected by default. When set to &quot;Deposited&quot;, the transaction will be displayed on the Payout tab.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Internal Memo / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Notes regarding settlement, invoice number..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-ink-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
                >
                  {editingItem ? "Save Changes" : "Create Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction View Slip Modal */}
      {viewingItem && (() => {
        const gross = Number(viewingItem.amount) || 0;
        const merchantFee = Number(viewingItem.additionalFee) || 0;
        const feeRatio = gross > 0 ? ((merchantFee / gross) * 100).toFixed(2) : "0.00";
        const reserveRate = viewingCommission?.reserveRate || viewingItem.reservePercent || "0%";
        const reserveAmt = viewingCommission?.reserveAmount || 0;
        const commAmt = viewingCommission?.totalCommissionAmount || 0;
        const commRate = viewingCommission?.commissionRate || "20%";

        const isModalTwoParty =
          viewingCommission?.commissionStructure === "TWO_PARTY" ||
          viewingClient?.commissionStructure === "TWO_PARTY" ||
          (viewingItem as any)?.commissionStructure === "TWO_PARTY" ||
          (viewingCommission?.thirdPartyCommissionAmount || 0) > 0 ||
          parseFloat(String(viewingCommission?.thirdPartyCommissionRate || "0").replace("%", "")) > 0 ||
          parseFloat(String(viewingClient?.thirdPartyCommissionPercent || "0").replace("%", "")) > 0 ||
          parseFloat(String((viewingItem as any)?.thirdPartyCommissionPercent || "0").replace("%", "")) > 0;

        const ourComm = isModalTwoParty ? (viewingCommission?.ourCommissionAmount ?? commAmt) : commAmt;
        const ourRate = viewingCommission?.ourCommissionRate || commRate;
        const thirdPartyComm = isModalTwoParty ? (viewingCommission?.thirdPartyCommissionAmount ?? 0) : 0;
        const thirdPartyRate =
          viewingCommission?.thirdPartyCommissionRate ||
          viewingClient?.thirdPartyCommissionPercent ||
          (viewingItem as any)?.thirdPartyCommissionPercent ||
          "0%";
        const thirdPartyAgent =
          viewingCommission?.thirdPartyName ||
          viewingClient?.thirdPartyName ||
          (viewingItem as any)?.thirdPartyName ||
          "";

        const netAmount =
          viewingCommission?.clientPayout ?? Math.max(0, gross - merchantFee - commAmt - reserveAmt);

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-canvas border border-ink-border rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4 my-auto">
              {/* Header with Title, ID Badge & Close */}
              <div className="pb-3 border-b border-ink-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-black text-ink">
                    Transaction Audit Record
                  </h3>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    {viewingItem.id}
                  </span>
                  {viewingItem.voucherNumber && viewingItem.voucherNumber !== viewingItem.id && (
                    <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {viewingItem.voucherNumber}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setViewingItem(null)}
                  className="text-ink-muted hover:text-ink p-1 rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Landscape 2-Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                {/* Left Column: Transaction Identification & Parties */}
                <div className="bg-canvas-subtle/50 rounded-xl p-4 border border-ink-border/60 space-y-2 text-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted pb-1.5 border-b border-ink-border/40">
                    Transaction Details & Counterparty
                  </div>

                  {/* Voucher Number */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">Voucher Number:</span>
                    <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-blue-50 text-blue-700 border border-blue-200">
                      {viewingItem.voucherNumber || viewingItem.id}
                    </span>
                  </div>

                  {/* Transaction Date */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">Transaction Date:</span>
                    <span className="font-mono font-bold text-ink">
                      {viewingItem.transactionDate}
                    </span>
                  </div>

                  {/* Payment Method */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">Payment Method:</span>
                    <span className="font-bold text-ink">
                      {viewingItem.paymentMethodName || "Debit Card"}
                    </span>
                  </div>

                  {/* Client Account */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">Client Account:</span>
                    <span className="font-bold text-ink truncate max-w-[170px]" title={viewingItem.clientName}>
                      {viewingItem.clientName || "Direct / Unassigned"}
                    </span>
                  </div>

                  {/* Customer Name */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">Customer Name:</span>
                    <span className="font-bold text-blue-600 truncate max-w-[170px]" title={viewingItem.customerName}>
                      {viewingItem.customerName || "None"}
                    </span>
                  </div>

                  {/* Payment Processor */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">Payment Processor:</span>
                    <span className="text-ink font-medium">
                      {viewingItem.paymentProcessorName || "Unassigned / Direct"}
                    </span>
                  </div>

                  {/* External Reference */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-ink-muted font-medium">External Reference:</span>
                    <span className="font-mono text-ink text-[11px]">
                      {viewingItem.externalReference || "None"}
                    </span>
                  </div>

                  {/* Status */}
                  <div className="flex items-center justify-between py-1 pt-1.5 border-t border-ink-border/40">
                    <span className="text-ink-muted font-medium">Status:</span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                      viewingItem.status === "Captured"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : viewingItem.status === "Pending"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : viewingItem.status === "Hold"
                        ? "bg-purple-50 text-purple-700 border-purple-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}>
                      {viewingItem.status}
                    </span>
                  </div>

                  {/* Payout Settlement Status */}
                  <div className="flex items-center justify-between py-1 border-t border-ink-border/40">
                    <span className="text-ink-muted font-medium">Payout Settlement:</span>
                    {paidTxnIds.includes(viewingItem.id) ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1.5 font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        PAYOUT SENT
                      </span>
                    ) : viewingItem.depositedStatus === "Deposited" ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-200 flex items-center gap-1.5 font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        PAYOUT DUE
                      </span>
                    ) : viewingItem.depositedStatus === "Hold" ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border bg-zinc-100 text-zinc-700 border-zinc-200 flex items-center gap-1.5 font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                        ON HOLD
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border bg-slate-50 text-slate-600 border-slate-200 flex items-center gap-1.5 font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                        NOT DEPOSITED
                      </span>
                    )}
                  </div>

                  {/* Deposited Status */}
                  <div className="flex items-center justify-between py-1 border-t border-ink-border/40">
                    <span className="text-ink-muted font-medium">Deposited Status:</span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                      viewingItem.depositedStatus === "Deposited"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : viewingItem.depositedStatus === "Hold"
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : "bg-canvas-subtle text-ink-muted border-ink-border"
                    }`}>
                      {viewingItem.depositedStatus || "Unselected (Not Deposited)"}
                    </span>
                  </div>
                </div>

                {/* Right Column: Financial Breakdown & Settlement */}
                <div className="space-y-3">
                  <div className="bg-canvas-subtle/50 rounded-xl p-4 border border-ink-border/60 space-y-2 text-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted pb-1.5 border-b border-ink-border/40">
                      Settlement & Breakdown
                    </div>

                    {/* Gross Amount */}
                    <div className="flex items-center justify-between py-1">
                      <span className="text-ink-muted font-medium">Gross Amount:</span>
                      <span className="font-mono font-bold text-ink text-sm">
                        ${gross.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    {/* Merchant Fee */}
                    <div className="flex items-center justify-between py-1">
                      <span className="text-ink-muted font-medium">Merchant Fee:</span>
                      <div className="text-right">
                        <span className="font-mono font-bold text-blue-600">
                          ${merchantFee.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                        <span className="block text-[10px] text-ink-muted font-mono">
                          {feeRatio}%
                        </span>
                      </div>
                    </div>

                    {/* Net Receivable */}
                    <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80">
                      <div>
                        <span className="text-emerald-950 font-bold block text-xs">Net Receivable:</span>
                        <span className="block text-[9px] text-emerald-700">Gross − Merchant Fee (Commission Base)</span>
                      </div>
                      <span className="font-mono font-bold text-emerald-900 text-sm">
                        ${Math.max(0, gross - merchantFee).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    {/* Security Reserve Held */}
                    <div className="flex items-center justify-between py-1">
                      <span className="text-ink-muted font-medium">Security Reserve Held:</span>
                      <span className="font-mono text-ink">
                        {reserveRate} (${reserveAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })})
                      </span>
                    </div>

                    {/* Revenue & Third Party Commission */}
                    {isModalTwoParty ? (
                      <>
                        {/* Revenue (FoundaPay Platform Commission) */}
                        <div className="flex items-center justify-between py-1">
                          <span className="text-ink-muted font-medium">Revenue:</span>
                          <div className="text-right">
                            <span className="font-mono font-bold text-ink">
                              ${ourComm.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </span>
                            <span className="block text-[10px] text-ink-muted font-mono">
                              {ourRate} of Net Receivable (Platform)
                            </span>
                          </div>
                        </div>

                        {/* Third Party Commission */}
                        <div className="flex items-center justify-between py-1">
                          <div>
                            <span className="text-indigo-950 font-bold block">Third Party Commission:</span>
                            {thirdPartyAgent && (
                              <span className="text-[10px] text-indigo-700 block font-medium">
                                Beneficiary: {thirdPartyAgent}
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-bold text-indigo-700">
                              ${thirdPartyComm.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </span>
                            <span className="block text-[10px] text-indigo-600 font-mono">
                              {thirdPartyRate} of Net Receivable
                            </span>
                          </div>
                        </div>

                        {/* Two-Party Split Active Callout Banner */}
                        <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200/80 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-bold text-indigo-950">
                            <span>Two-Party Commission Split Active:</span>
                            <span className="font-mono text-indigo-700">
                              Total ${(ourComm + thirdPartyComm).toFixed(2)} ({ourRate} + {thirdPartyRate})
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-indigo-800 font-mono">
                            <span>• Revenue: <strong>${ourComm.toFixed(2)}</strong> ({ourRate})</span>
                            <span>• Third Party ({thirdPartyAgent || "Agent"}): <strong>${thirdPartyComm.toFixed(2)}</strong> ({thirdPartyRate})</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between py-1">
                        <span className="text-ink-muted font-medium">Revenue:</span>
                        <div className="text-right">
                          <span className="font-mono font-bold text-ink">
                            ${commAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </span>
                          <span className="block text-[10px] text-ink-muted font-mono">
                            {commRate} of Net Receivable
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Net Amount Highlight Box */}
                    <div className="pt-2 border-t border-ink-border/40">
                      <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                        <div>
                          <span className="font-bold text-ink text-xs block">Net Amount:</span>
                          <span className="text-[10px] text-emerald-800 font-medium">
                            {paidTxnIds.includes(viewingItem.id) ? "Settlement Disbursed to Client" : "Net Client Settlement (Due)"}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-black text-base text-emerald-700 bg-white px-2.5 py-1 rounded-md border border-emerald-300 shadow-xs inline-block">
                            ${netAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Metadata & Audit Memo */}
                  <div className="bg-canvas-subtle/50 rounded-xl p-3 border border-ink-border/60 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink-muted">Recorded By:</span>
                      <span className="font-bold text-ink">
                        {viewingItem.createdBy || user?.name || "Harry Kennedy"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink-muted">Created Timestamp:</span>
                      <span className="font-mono text-ink-muted">
                        {viewingItem.createdAt || `${viewingItem.transactionDate} 12:14:32`}
                      </span>
                    </div>
                    {viewingItem.notes && (
                      <div className="pt-1.5 border-t border-ink-border/40">
                        <span className="text-ink-muted font-medium text-[11px] block mb-1">Audit Memo:</span>
                        <p className="bg-white dark:bg-canvas p-2 rounded border border-ink-border text-ink text-[11px] leading-relaxed">
                          {viewingItem.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end pt-3 border-t border-ink-border">
                <button
                  onClick={() => setViewingItem(null)}
                  className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
                >
                  Close View
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Process Refund / Chargeback Modal (Uses Client's Configured Refund Policy) */}
      {refundingItem && refundingCommission && (() => {
        const client = refundingClient;
        const refundCalc = refundingCommission.refundCalculation;
        const methodKey = (refundCalc?.methodId || client?.refundMethod || "METHOD_1") as keyof typeof CALCULATION_METHODS;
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
                    <span className="font-bold text-ink text-sm">{client?.name || refundingItem.clientName || "Direct Client"}</span>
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

      <CascadeDeleteModal
        pending={pendingCascade}
        acknowledged={acknowledged}
        onAcknowledgeChange={setAcknowledged}
        isDeleting={isDeleting}
        cascadeError={cascadeError}
        onConfirm={confirmCascadeDelete}
        onCancel={cancelCascade}
      />
    </div>
  );
}
