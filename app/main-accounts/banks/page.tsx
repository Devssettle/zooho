"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_BANKS, Bank } from "@/lib/initialData";
import { CascadeDeleteModal, useCascadeDelete } from "@/components/CascadeDeleteModal";
import {
  Landmark,
  Plus,
  Search,
  Pen,
  Trash2,
  CheckCircle2,
  X,
  Lock,
} from "lucide-react";

export default function BanksPage() {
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
  const [banks, setBanks] = useState<Bank[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<Bank | null>(null);
  const [formData, setFormData] = useState({
    bankName: "",
    accountTitle: "",
    accountNumberIban: "",
    currency: "USD",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });
  const [alertNotice, setAlertNotice] = useState<string | null>(null);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const loadBanksFromMysql = () => {
    fetch("/api/banks", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setBanks(res.data);
      })
      .catch((e) => console.error(e));
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("erp_master_banks");
      if (stored) {
        setBanks(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    loadBanksFromMysql();

    const handleSync = () => loadBanksFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("erp_master_banks", JSON.stringify(banks));
    }
  }, [banks, mounted]);

  const filtered = banks.filter((b) => {
    const q = search.toLowerCase();
    const matchesSearch =
      b.bankName.toLowerCase().includes(q) ||
      b.accountTitle.toLowerCase().includes(q) ||
      (b.accountNumberIban || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingBank(null);
    setFormData({
      bankName: "",
      accountTitle: "",
      accountNumberIban: "",
      currency: "USD",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (bank: Bank) => {
    setEditingBank(bank);
    setFormData({
      bankName: bank.bankName,
      accountTitle: bank.accountTitle,
      accountNumberIban: bank.accountNumberIban,
      currency: bank.currency,
      status: bank.status,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.bankName.trim() || !formData.accountTitle.trim()) return;

    if (editingBank) {
      const updated = { ...editingBank, ...formData };
      setBanks((prev) =>
        prev.map((b) => (b.id === editingBank.id ? updated : b))
      );
      fetch("/api/banks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      }).catch((e) => console.error("MySQL bank save error:", e));
      showAlert(`Updated bank account "${formData.bankName}" in MySQL`);
    } else {
      const newBank: Bank = {
        id: `bank-${Date.now().toString(36)}`,
        ...formData,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setBanks((prev) => [newBank, ...prev]);
      fetch("/api/banks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newBank),
      }).catch((e) => console.error("MySQL bank save error:", e));
      showAlert(`Added bank account "${formData.bankName}" to MySQL`);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (bank: Bank) => {
    requestDelete({
      entityLabel: "Bank Account",
      itemName: bank.bankName,
      endpoint: "/api/banks",
      id: bank.id,
      onSuccess: () => {
        setBanks((prev) => prev.filter((b) => b.id !== bank.id));
        showAlert(`Deleted bank account "${bank.bankName}" from MySQL`);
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
          Your role is not authorized to manage settlement bank accounts.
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
            <Landmark className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Banks Name Setup</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Operational settlement accounts, depository institutions and clearing IBANs.
          </p>
        </div>
        <div>
          {canEdit("MAIN_ACCOUNTS") ? (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bank Account</span>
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
            placeholder="Search bank name, IBAN..."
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

      {/* Banks Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Bank Name</th>
                <th className="py-3 px-4">Account Title / Purpose</th>
                <th className="py-3 px-4">IBAN / Account Number</th>
                <th className="py-3 px-4">Currency</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-ink-muted text-xs">
                    No bank accounts found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((bank) => (
                  <tr key={bank.id} className="hover:bg-canvas-subtle/60 transition">
                    <td className="py-3 px-4 font-bold text-ink">{bank.bankName}</td>
                    <td className="py-3 px-4 text-ink font-medium">{bank.accountTitle}</td>
                    <td className="py-3 px-4 font-mono text-ink-muted">{bank.accountNumberIban}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-canvas-subtle border border-ink-border text-[11px]">
                        {bank.currency}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          bank.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                        }`}
                      >
                        {bank.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted">{bank.createdAt}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {canEdit("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleOpenEdit(bank)}
                          className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                          title="Edit Bank"
                        >
                          <Pen className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleDelete(bank)}
                          className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete Bank"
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
                {editingBank ? "Edit Bank Account" : "Add Settlement Bank Account"}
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
                <label className="block text-xs font-bold text-ink mb-1">Bank Name</label>
                <input
                  type="text"
                  required
                  placeholder="JPMorgan Chase Bank"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Account Title / Purpose</label>
                <input
                  type="text"
                  required
                  placeholder="Primary Operations Clearing"
                  value={formData.accountTitle}
                  onChange={(e) => setFormData({ ...formData, accountTitle: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">IBAN / Account Number</label>
                <input
                  type="text"
                  required
                  placeholder="US89CHAS12345678901234"
                  value={formData.accountNumberIban}
                  onChange={(e) => setFormData({ ...formData, accountNumberIban: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Currency</label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CAD">CAD ($)</option>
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
                  {editingBank ? "Save Changes" : "Save Bank Account"}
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
