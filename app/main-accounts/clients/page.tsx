"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_CLIENTS, INITIAL_PROCESSORS, Client, PaymentProcessor } from "@/lib/initialData";
import { CALCULATION_METHODS } from "@/lib/foundapay";
import { CascadeDeleteModal, useCascadeDelete } from "@/components/CascadeDeleteModal";
import {
  UsersRound,
  Plus,
  Search,
  Pen,
  Trash2,
  CheckCircle2,
  X,
  Lock,
  Download,
  Eye,
  CreditCard,
  ShieldAlert,
  Percent,
  Key,
  EyeOff,
  CircleAlert,
  Loader2,
} from "lucide-react";

export default function ClientsPage() {
  const { canView, canEdit, canDelete } = useAuth();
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
  const [clients, setClients] = useState<Client[]>([]);
  const [processors, setProcessors] = useState<PaymentProcessor[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [procFilter, setProcFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [viewingClient, setViewingClient] = useState<Client | null>(null);
  const [showPortalPassword, setShowPortalPassword] = useState(false);

  const [formData, setFormData] = useState({
    clientCode: "",
    name: "",
    phone: "",
    email: "",
    feesBear: "Yes" as "Yes" | "No",
    commissionPercent: "1.5%",
    commissionStructure: "ONE_PARTY" as "ONE_PARTY" | "TWO_PARTY",
    thirdPartyCommissionPercent: "0%",
    thirdPartyName: "",
    reservePercent: "5.0%",
    securityDeposit: 5000,
    previousBalance: 0,
    refundTermPercent: "2.0%",
    refundMethod: "METHOD_1",
    processorChargebackFee: 15,
    paymentProcessorId: "",
    paymentProcessorName: "",
    loginEmail: "",
    loginPassword: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });

  const [alertNotice, setAlertNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const loadClientsFromMysql = () => {
    fetch("/api/clients", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && !res.fallback) {
          setClients(res.data);
          try {
            localStorage.setItem("erp_master_clients", JSON.stringify(res.data));
          } catch {}
        }
      })
      .catch((e) => console.error("MySQL clients load error:", e));

    fetch("/api/payment-processors", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && !res.fallback) {
          setProcessors(res.data);
        }
      })
      .catch((e) => console.error(e));
  };

  useEffect(() => {
    try {
      const storedClients = localStorage.getItem("erp_master_clients");
      if (storedClients) {
        const parsed = JSON.parse(storedClients);
        if (Array.isArray(parsed)) {
          const seen = new Set<string>();
          const deduped: Client[] = [];
          for (const c of parsed) {
            if (!c) continue;
            // Normalize Apex Logistics code to CLI-900 if it had CLI-903 to avoid colliding with Kestrel Bio Medical
            const code = ((c.id === "cli-1" || c.name === "Apex Logistics International") && c.clientCode === "CLI-903")
              ? "CLI-900"
              : (c.clientCode || "").trim().toUpperCase();
            if (code && seen.has(code)) continue;
            if (code) seen.add(code);
            deduped.push({ ...c, clientCode: code });
          }
          setClients(deduped);
        }
      }
      const storedProcs = localStorage.getItem("erp_master_processors");
      if (storedProcs) setProcessors(JSON.parse(storedProcs));
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    loadClientsFromMysql();

    const handleSync = () => loadClientsFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("erp_master_clients", JSON.stringify(clients));
    }
  }, [clients, mounted]);

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      (c.clientCode || "").toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    const matchesProc = procFilter === "ALL" || c.paymentProcessorId === procFilter;
    return matchesSearch && matchesStatus && matchesProc;
  });

  const handleOpenAdd = () => {
    setEditingClient(null);
    setShowPortalPassword(false);
    setValidationError(null);
    const defaultProc = processors[0] || { id: "", name: "" };
    let nextNum = 900 + clients.length + 1;
    while (clients.some((c) => (c.clientCode || "").toUpperCase() === `CLI-${nextNum}`)) {
      nextNum++;
    }
    setFormData({
      clientCode: `CLI-${nextNum}`,
      name: "",
      phone: "",
      email: "",
      feesBear: "Yes",
      commissionPercent: "1.5%",
      commissionStructure: "ONE_PARTY",
      thirdPartyCommissionPercent: "0%",
      thirdPartyName: "",
      reservePercent: "5.0%",
      securityDeposit: 5000,
      previousBalance: 0,
      refundTermPercent: "2.0%",
      refundMethod: "METHOD_1",
      processorChargebackFee: 15,
      paymentProcessorId: defaultProc.id,
      paymentProcessorName: defaultProc.name,
      loginEmail: "",
      loginPassword: "Password123!",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Client) => {
    setEditingClient(c);
    setShowPortalPassword(false);
    setValidationError(null);
    setFormData({
      clientCode: c.clientCode,
      name: c.name,
      phone: c.phone,
      email: c.email,
      feesBear: c.feesBear,
      commissionPercent: c.commissionPercent,
      commissionStructure: (c.commissionStructure as any) || "ONE_PARTY",
      thirdPartyCommissionPercent: c.thirdPartyCommissionPercent || "0%",
      thirdPartyName: c.thirdPartyName || "",
      reservePercent: c.reservePercent,
      securityDeposit: c.securityDeposit,
      previousBalance: c.previousBalance || 0,
      refundTermPercent: c.refundTermPercent || "2.0%",
      refundMethod: c.refundMethod,
      processorChargebackFee: c.processorChargebackFee || 0,
      paymentProcessorId: c.paymentProcessorId || "",
      paymentProcessorName: c.paymentProcessorName || "",
      loginEmail: c.loginEmail || "",
      loginPassword: c.loginPassword || "",
      status: c.status,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      setValidationError("Please enter a Client Legal / Trading Name.");
      return;
    }

    const trimmedCode = formData.clientCode.trim().toUpperCase();
    if (!trimmedCode) {
      setValidationError("Please enter a Client Code (e.g. CLI-911).");
      return;
    }

    const targetBillingEmail = formData.email.trim().toLowerCase();
    const targetLoginEmail = (formData.loginEmail.trim() || formData.email.trim()).toLowerCase();

    if (!targetBillingEmail && !targetLoginEmail) {
      setValidationError("Please enter a valid email address. Every client must have a unique email address.");
      return;
    }

    // RULE 1: Enforce Unique Client Code across active clients list
    const codeConflict = clients.find((c) => {
      if (editingClient && c.id === editingClient.id) return false;
      return (c.clientCode || "").trim().toUpperCase() === trimmedCode;
    });

    if (codeConflict) {
      setValidationError(
        `Client Code "${trimmedCode}" is already in use by "${codeConflict.name}". Each client must have a unique client code.`
      );
      return;
    }

    // RULE 2: Enforce Unique Email across active clients list
    const emailConflict = clients.find((c) => {
      if (editingClient && c.id === editingClient.id) return false;
      const cBilling = (c.email || "").trim().toLowerCase();
      const cLogin = (c.loginEmail || "").trim().toLowerCase();

      const billingMatches = targetBillingEmail && (cBilling === targetBillingEmail || cLogin === targetBillingEmail);
      const loginMatches = targetLoginEmail && (cBilling === targetLoginEmail || cLogin === targetLoginEmail);

      return Boolean(billingMatches || loginMatches);
    });

    if (emailConflict) {
      const conflictingEmail = targetLoginEmail || targetBillingEmail;
      setValidationError(
        `Email "${conflictingEmail}" is already registered to "${emailConflict.name}" (${emailConflict.clientCode}). Each client must have a unique email address.`
      );
      return;
    }

    const matchedProc = processors.find((p) => p.id === formData.paymentProcessorId);
    const procId = matchedProc ? matchedProc.id : "";
    const procName = matchedProc ? matchedProc.name : "";

    const finalLoginEmail = formData.loginEmail.trim() || formData.email.trim();
    const finalLoginPassword = formData.loginPassword.trim() || "Password123!";

    const clientPayload = {
      ...formData,
      clientCode: trimmedCode,
      name: trimmedName,
      loginEmail: finalLoginEmail,
      loginPassword: finalLoginPassword,
      paymentProcessorId: procId,
      paymentProcessorName: procName,
    };

    setIsSaving(true);
    try {
      if (editingClient) {
        const updatedClient = {
          ...editingClient,
          ...clientPayload,
        };
        const res = await fetch("/api/clients", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedClient),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setValidationError(data.error || "Failed to update client in database.");
          setIsSaving(false);
          return;
        }
        setClients((prev) =>
          prev.map((c) => (c.id === editingClient.id ? updatedClient : c))
        );
        showAlert(`Updated client "${formData.name}" in MySQL`);
      } else {
        const newClient: Client = {
          id: `cli-${Date.now().toString(36)}`,
          ...clientPayload,
          createdAt: new Date().toISOString().split("T")[0],
        };
        const res = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newClient),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setValidationError(data.error || "Failed to create client in database.");
          setIsSaving(false);
          return;
        }
        setClients((prev) => [newClient, ...prev]);
        showAlert(`Added client "${formData.name}" to MySQL`);
      }
      setIsModalOpen(false);
      loadClientsFromMysql();
    } catch (err: any) {
      setValidationError(err?.message || "Network error while saving client.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (c: Client) => {
    requestDelete({
      entityLabel: "Client",
      itemName: c.name,
      endpoint: "/api/clients",
      id: c.id,
      onSuccess: () => {
        setClients((prev) => {
          const next = prev.filter((item) => item.id !== c.id);
          try {
            localStorage.setItem("erp_master_clients", JSON.stringify(next));
          } catch {}
          return next;
        });
        showAlert(`Deleted client "${c.name}" and its related records from MySQL`);
      },
    });
  };

  const exportCSV = () => {
    const headers = [
      "Client Code",
      "Client Name",
      "Phone",
      "Email",
      "Fees Bear",
      "Commission %",
      "Reserve %",
      "Security Deposit",
      "Closing Balance",
      "Refund Policy",
      "Processor Fee",
      "Processor",
      "Status",
    ];
    const rows = filtered.map((c) => [
      `"${c.clientCode || ""}"`,
      `"${c.name}"`,
      `"${c.phone || ""}"`,
      `"${c.email || ""}"`,
      `"${c.feesBear}"`,
      `"${c.commissionPercent}"`,
      `"${c.reservePercent}"`,
      c.securityDeposit,
      c.previousBalance || 0,
      `"${c.refundMethod}"`,
      c.processorChargebackFee || 0,
      `"${c.paymentProcessorName || ""}"`,
      `"${c.status}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CoreERP_Clients_${new Date().toISOString().slice(0, 10)}.csv`);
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
          Your role is not authorized to access client master registries.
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
            <UsersRound className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Clients Name Setup</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Registered merchant clients, agreed commission schedules, reserves and refund recovery rules.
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
          {canEdit("MAIN_ACCOUNTS") ? (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Client</span>
            </button>
          ) : (
            <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-canvas-subtle text-ink-muted border border-ink-border">
              Read-Only Mode
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-canvas p-3 rounded-xl border border-ink-border shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search client name, code, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <select
            value={procFilter}
            onChange={(e) => setProcFilter(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          >
            <option value="ALL">All Processors</option>
            {processors.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Deactivated</option>
          </select>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Client Code</th>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Contact Details</th>
                <th className="py-3 px-4">Commission %</th>
                <th className="py-3 px-4">Closing Balance</th>
                <th className="py-3 px-4">Fees Bear</th>
                <th className="py-3 px-4">Payment Processor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-ink-muted text-xs">
                    No clients found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((client) => {
                  return (
                    <tr key={client.id} className="hover:bg-canvas-subtle/60 transition">
                      <td className="py-3 px-4 font-mono font-bold text-ink">{client.clientCode}</td>
                      <td className="py-3 px-4 font-bold text-ink">{client.name}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink">{client.phone}</div>
                        <div className="text-[11px] font-mono text-ink-muted">{client.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-ink">{client.commissionPercent}</div>
                        {client.commissionStructure === "TWO_PARTY" && (
                          <div className="text-[10px] text-purple-700 font-semibold whitespace-nowrap">
                            +{client.thirdPartyCommissionPercent || "0%"} 3rd Party
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-ink">
                        {client.previousBalance !== undefined && client.previousBalance !== 0 ? (
                          <span className="font-bold text-brand bg-brand-light/60 px-2 py-0.5 rounded border border-brand/20">
                            ${Number(client.previousBalance).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            client.feesBear === "Yes"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {client.feesBear === "Yes" ? "Client" : "Absorbed"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-ink-muted">{client.paymentProcessorName}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            client.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                          }`}
                        >
                          {client.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setViewingClient(client)}
                          className="p-1 text-ink-muted hover:text-brand hover:bg-brand-light rounded transition"
                          title="View Client Detail"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit("MAIN_ACCOUNTS") && (
                          <button
                            onClick={() => handleOpenEdit(client)}
                            className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                            title="Edit Client"
                          >
                            <Pen className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete("MAIN_ACCOUNTS") && (
                          <button
                            onClick={() => handleDelete(client)}
                            className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                            title="Delete Client"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
                {editingClient ? "Edit Client Setup" : "Add New Client Counterparty"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {validationError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2 animate-in fade-in">
                  <CircleAlert className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <strong className="font-bold block text-rose-900">Uniqueness Rule Violation:</strong>
                    <span>{validationError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setValidationError(null)}
                    className="text-rose-500 hover:text-rose-800 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Client Code <span className="text-[10px] text-ink-muted font-normal">(Unique Identifier)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.clientCode}
                    onChange={(e) => {
                      if (validationError) setValidationError(null);
                      setFormData({ ...formData, clientCode: e.target.value });
                    }}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Client Legal / Trading Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Apex Logistics Ltd"
                    value={formData.name}
                    onChange={(e) => {
                      if (validationError) setValidationError(null);
                      setFormData({ ...formData, name: e.target.value });
                    }}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Billing Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 123-4567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Billing Email <span className="text-[10px] text-ink-muted font-normal">(Must be unique)</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="billing@client.com"
                    value={formData.email}
                    onChange={(e) => {
                      if (validationError) setValidationError(null);
                      const newEmail = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        email: newEmail,
                        loginEmail: (!prev.loginEmail || prev.loginEmail === prev.email) ? newEmail : prev.loginEmail,
                      }));
                    }}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Client Portal Credentials Section */}
              <div className="bg-canvas-subtle p-3.5 rounded-xl border border-ink-border space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <Key className="w-3.5 h-3.5 text-brand" />
                    <span className="text-[11px] font-bold text-ink uppercase tracking-wider">
                      Client Portal Login Credentials
                    </span>
                  </div>
                  <span className="text-[10px] text-brand font-bold bg-brand-light/60 px-2 py-0.5 rounded border border-brand/20">
                    /client-login
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Portal Login Email <span className="text-[10px] text-ink-muted font-normal">(Must be unique)</span>
                    </label>
                    <input
                      type="email"
                      placeholder={formData.email || "portal@client.com"}
                      value={formData.loginEmail}
                      onChange={(e) => {
                        if (validationError) setValidationError(null);
                        setFormData({ ...formData, loginEmail: e.target.value });
                      }}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-medium focus:outline-none focus:border-brand"
                    />
                    <p className="text-[10px] text-ink-muted mt-1">
                      Merchant portal login email (defaults to billing email if empty). Must be unique.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-ink">
                        Portal Login Password
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            loginPassword: "Password123!",
                          })
                        }
                        className="text-[10px] text-brand hover:underline font-bold"
                      >
                        Reset Default
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPortalPassword ? "text" : "password"}
                        placeholder="Password123!"
                        value={formData.loginPassword}
                        onChange={(e) => setFormData({ ...formData, loginPassword: e.target.value })}
                        className="w-full text-xs pl-3 pr-9 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-mono focus:outline-none focus:border-brand"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPortalPassword(!showPortalPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition"
                        tabIndex={-1}
                      >
                        {showPortalPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[10px] text-ink-muted mt-1">
                      Default: <span className="font-mono font-bold text-ink">Password123!</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Commercials Section */}
              <div className="bg-canvas-subtle p-3.5 rounded-xl border border-ink-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-ink uppercase tracking-wider block">
                    Commercial Schedule & Fee Policies
                  </span>
                  {formData.commissionStructure === "TWO_PARTY" && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                      Two-Party Split Active
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Commission Rate</label>
                    <input
                      type="text"
                      placeholder="1.5%"
                      value={formData.commissionPercent}
                      onChange={(e) => setFormData({ ...formData, commissionPercent: e.target.value })}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-mono focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Reserve Hold Rate</label>
                    <input
                      type="text"
                      placeholder="5.0%"
                      value={formData.reservePercent}
                      onChange={(e) => setFormData({ ...formData, reservePercent: e.target.value })}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-mono focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Security Deposit ($)</label>
                    <input
                      type="number"
                      placeholder="5000"
                      value={formData.securityDeposit}
                      onChange={(e) => setFormData({ ...formData, securityDeposit: Number(e.target.value) || 0 })}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-mono focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Opening Balance ($)
                      <span className="text-[10px] text-ink-muted font-normal ml-1">(Optional)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      title="Enter a positive credit or a negative debit balance."
                      placeholder="0.00"
                      value={formData.previousBalance !== undefined && formData.previousBalance !== 0 ? formData.previousBalance : (formData.previousBalance === 0 ? "0" : "")}
                      onChange={(e) => setFormData({ ...formData, previousBalance: e.target.value === "" ? 0 : Number(e.target.value) })}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-mono focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                {/* Third Party Commission Selection Box */}
                <div className="bg-canvas p-3 rounded-xl border border-ink-border space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-xs font-bold text-ink mb-1">
                        Third Party Commission Selection
                      </label>
                      <select
                        value={formData.commissionStructure}
                        onChange={(e) => setFormData({ ...formData, commissionStructure: e.target.value as any })}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand cursor-pointer"
                      >
                        <option value="ONE_PARTY">Single-Party (No 3rd Party Commission)</option>
                        <option value="TWO_PARTY">Two-Party Split (Apply 3rd Party Commission)</option>
                      </select>
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {formData.commissionStructure === "TWO_PARTY" ? (
                        <span className="text-purple-700 font-medium">
                          Two-party split enabled: Net settlement will allocate separate commission to third-party partner.
                        </span>
                      ) : (
                        <span>
                          Standard setup: 100% of agreed commission is retained directly by the company.
                        </span>
                      )}
                    </div>
                  </div>

                  {formData.commissionStructure === "TWO_PARTY" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-ink-border animate-in fade-in">
                      <div>
                        <label className="block text-xs font-bold text-purple-900 mb-1">
                          3rd Party Commission Rate
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 2.0%"
                          value={formData.thirdPartyCommissionPercent}
                          onChange={(e) => setFormData({ ...formData, thirdPartyCommissionPercent: e.target.value })}
                          className="w-full text-xs px-3 py-2 rounded-lg border border-purple-300 bg-purple-50/40 text-ink font-mono focus:outline-none focus:border-purple-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-purple-900 mb-1">
                          3rd Party Beneficiary / Agent Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Referral Partner / Agent LLC"
                          value={formData.thirdPartyName}
                          onChange={(e) => setFormData({ ...formData, thirdPartyName: e.target.value })}
                          className="w-full text-xs px-3 py-2 rounded-lg border border-purple-300 bg-purple-50/40 text-ink font-medium focus:outline-none focus:border-purple-600"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Who Bears Merchant Fees?
                    </label>
                    <select
                      value={formData.feesBear}
                      onChange={(e) => setFormData({ ...formData, feesBear: e.target.value as any })}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-medium focus:outline-none focus:border-brand"
                    >
                      <option value="Yes">Yes — Deduct from Client Payout</option>
                      <option value="No">No — Company Absorbs Fees</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Refund & Chargeback Policy
                    </label>
                    <select
                      value={formData.refundMethod}
                      onChange={(e) => setFormData({ ...formData, refundMethod: e.target.value })}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-medium focus:outline-none focus:border-brand"
                    >
                      <option value="METHOD_1">Method 1 — 50% FoundaPay Fee Recovery</option>
                      <option value="METHOD_2">Method 2 — 0% Fee Recovery (Waived)</option>
                      <option value="METHOD_3">Method 3 — 100% Fee Recovery (Full Gross)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Assigned Payment Processor
                  </label>
                  <select
                    value={formData.paymentProcessorId}
                    onChange={(e) => setFormData({ ...formData, paymentProcessorId: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas text-ink font-medium focus:outline-none focus:border-brand"
                  >
                    <option value="">-- None / Unassigned --</option>
                    {processors.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Client Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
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
                  disabled={isSaving}
                  className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSaving ? "Saving..." : editingClient ? "Save Changes" : "Save Client"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Detail Modal */}
      {viewingClient && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <div>
                <h3 className="text-base font-bold text-ink">{viewingClient.name}</h3>
                <p className="text-xs font-mono text-ink-muted">Code: {viewingClient.clientCode}</p>
              </div>
              <button
                onClick={() => setViewingClient(null)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-canvas-subtle p-3 rounded-xl border border-ink-border">
                <div>
                  <span className="text-ink-muted block text-[11px]">Primary Phone</span>
                  <span className="font-medium text-ink">{viewingClient.phone || "—"}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Billing Email</span>
                  <span className="font-mono text-ink">{viewingClient.email || "—"}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Portal Login Email</span>
                  <span className="font-mono font-bold text-brand">{viewingClient.loginEmail || viewingClient.email || "Same as Billing"}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Portal Password</span>
                  <span className="font-mono font-bold text-ink">{viewingClient.loginPassword || "Password123!"}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Assigned Processor</span>
                  <span className="font-medium text-ink">{viewingClient.paymentProcessorName}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">Status</span>
                  <span className="font-bold text-emerald-600">{viewingClient.status}</span>
                </div>
              </div>

              <div className="space-y-2 border border-ink-border rounded-xl p-4">
                <h4 className="font-bold text-ink uppercase tracking-wider text-[11px]">
                  Commercial Terms & Policies
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="bg-canvas-subtle p-2 rounded-lg border border-ink-border text-center">
                    <span className="text-[10px] text-ink-muted block">Commission</span>
                    <span className="font-mono font-bold text-ink">{viewingClient.commissionPercent}</span>
                  </div>
                  <div className="bg-canvas-subtle p-2 rounded-lg border border-ink-border text-center">
                    <span className="text-[10px] text-ink-muted block">Reserve Rate</span>
                    <span className="font-mono font-bold text-ink">{viewingClient.reservePercent}</span>
                  </div>
                  <div className="bg-canvas-subtle p-2 rounded-lg border border-ink-border text-center">
                    <span className="text-[10px] text-ink-muted block">Deposit Held</span>
                    <span className="font-mono font-bold text-ink">
                      ${viewingClient.securityDeposit?.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-canvas-subtle p-2 rounded-lg border border-ink-border text-center">
                    <span className="text-[10px] text-ink-muted block">Closing Balance</span>
                    <span className="font-mono font-bold text-brand">
                      ${Number(viewingClient.previousBalance || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-ink-muted space-y-1">
                  <div>
                    • <strong>Fee Absorption:</strong>{" "}
                    {viewingClient.feesBear === "Yes"
                      ? "Client bears all processor fees"
                      : "Company absorbs merchant fee costs"}
                  </div>
                  <div>
                    • <strong>Refund Recovery Policy:</strong>{" "}
                    {CALCULATION_METHODS[viewingClient.refundMethod as keyof typeof CALCULATION_METHODS]?.name ||
                      viewingClient.refundMethod}
                  </div>
                  <div>
                    • <strong>Arbitration Chargeback Fee:</strong> $
                    {viewingClient.processorChargebackFee || 0}
                  </div>
                  {viewingClient.commissionStructure === "TWO_PARTY" && (
                    <div>
                      • <strong>Third Party Commission Split:</strong>{" "}
                      <span className="text-purple-700 font-bold">{viewingClient.thirdPartyCommissionPercent || "0%"}</span>
                      {viewingClient.thirdPartyName ? ` (Beneficiary: ${viewingClient.thirdPartyName})` : ""}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                onClick={() => setViewingClient(null)}
                className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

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
