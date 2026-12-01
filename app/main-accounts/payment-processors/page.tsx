"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_PROCESSORS, INITIAL_COMPANIES, PaymentProcessor, Company } from "@/lib/initialData";
import { CascadeDeleteModal, useCascadeDelete } from "@/components/CascadeDeleteModal";
import {
  CreditCard,
  Plus,
  Search,
  Pen,
  Trash2,
  CheckCircle2,
  X,
  Lock,
} from "lucide-react";

export default function PaymentProcessorsPage() {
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
  const [processors, setProcessors] = useState<PaymentProcessor[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProc, setEditingProc] = useState<PaymentProcessor | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    linkedCompanyId: "",
    linkedCompanyName: "",
    type: "Credit Card / Debit Gateway",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });
  const [alertNotice, setAlertNotice] = useState<string | null>(null);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const loadProcessorsFromMysql = () => {
    fetch("/api/payment-processors", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && !res.fallback) setProcessors(res.data);
      })
      .catch((e) => console.error(e));

    fetch("/api/companies", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setCompanies(res.data);
      })
      .catch((e) => console.error(e));
  };

  useEffect(() => {
    try {
      const storedProcs = localStorage.getItem("erp_master_processors");
      if (storedProcs) setProcessors(JSON.parse(storedProcs));
      const storedComps = localStorage.getItem("erp_master_companies");
      if (storedComps) setCompanies(JSON.parse(storedComps));
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    loadProcessorsFromMysql();

    const handleSync = () => loadProcessorsFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("erp_master_processors", JSON.stringify(processors));
    }
  }, [processors, mounted]);

  const filtered = processors.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.linkedCompanyName.toLowerCase().includes(q) ||
      p.type.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingProc(null);
    const defaultComp = companies[0] || { id: "comp-1", name: "Global Financial Holdings LLC" };
    setFormData({
      name: "",
      linkedCompanyId: defaultComp.id,
      linkedCompanyName: defaultComp.name,
      type: "Credit Card / Debit Gateway",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (proc: PaymentProcessor) => {
    setEditingProc(proc);
    setFormData({
      name: proc.name,
      linkedCompanyId: proc.linkedCompanyId,
      linkedCompanyName: proc.linkedCompanyName,
      type: proc.type,
      status: proc.status,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const matchedComp = companies.find((c) => c.id === formData.linkedCompanyId);
    const linkedName = matchedComp ? matchedComp.name : formData.linkedCompanyName;

    if (editingProc) {
      const updated = {
        ...editingProc,
        ...formData,
        linkedCompanyName: linkedName,
      };
      setProcessors((prev) =>
        prev.map((p) => (p.id === editingProc.id ? updated : p))
      );
      fetch("/api/payment-processors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      }).catch((e) => console.error("MySQL processor save error:", e));
      showAlert(`Updated processor "${formData.name}" in MySQL`);
    } else {
      const newProc: PaymentProcessor = {
        id: `proc-${Date.now().toString(36)}`,
        ...formData,
        linkedCompanyName: linkedName,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setProcessors((prev) => [newProc, ...prev]);
      fetch("/api/payment-processors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProc),
      }).catch((e) => console.error("MySQL processor save error:", e));
      showAlert(`Added payment processor "${formData.name}" to MySQL`);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (proc: PaymentProcessor) => {
    requestDelete({
      entityLabel: "Payment Processor",
      itemName: proc.name,
      endpoint: "/api/payment-processors",
      id: proc.id,
      onSuccess: () => {
        setProcessors((prev) => prev.filter((p) => p.id !== proc.id));
        showAlert(`Deleted processor "${proc.name}" and related chain from MySQL`);
      },
    });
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
          Your role is not authorized to configure payment processor gateways.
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
            <CreditCard className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Payment Processor Setup</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Merchant gateway aggregators, interchange processors and acquiring channels.
          </p>
        </div>
        <div>
          {canEdit("MAIN_ACCOUNTS") ? (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Processor</span>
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
            placeholder="Search processor name, gateway type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Processors Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Processor Name</th>
                <th className="py-3 px-4">Linked Holding Entity</th>
                <th className="py-3 px-4">Gateway Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-muted text-xs">
                    No payment processors found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((proc) => (
                  <tr key={proc.id} className="hover:bg-canvas-subtle/60 transition">
                    <td className="py-3 px-4 font-bold text-ink">{proc.name}</td>
                    <td className="py-3 px-4 text-ink-muted font-medium">{proc.linkedCompanyName}</td>
                    <td className="py-3 px-4">
                      <span className="font-medium px-2 py-0.5 rounded bg-canvas-subtle border border-ink-border text-[11px] text-ink">
                        {proc.type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          proc.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                        }`}
                      >
                        {proc.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted">{proc.createdAt}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {canEdit("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleOpenEdit(proc)}
                          className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                          title="Edit Processor"
                        >
                          <Pen className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleDelete(proc)}
                          className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete Processor"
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

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
                {editingProc ? "Edit Payment Processor" : "Add Payment Processor"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1">Processor Name</label>
                <input
                  type="text"
                  required
                  placeholder="Stripe Gateway"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Linked Holding Company</label>
                <select
                  value={formData.linkedCompanyId}
                  onChange={(e) => setFormData({ ...formData, linkedCompanyId: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Gateway Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                >
                  <option value="Credit Card / Debit Gateway">Credit Card / Debit Gateway</option>
                  <option value="Multi-Currency Gateway">Multi-Currency Gateway</option>
                  <option value="Digital Wallet">Digital Wallet</option>
                  <option value="Wire Clearing">Wire Clearing</option>
                  <option value="Terminal POS">Terminal POS</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Status</label>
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
                  className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
                >
                  {editingProc ? "Save Changes" : "Save Processor"}
                </button>
              </div>
            </form>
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
