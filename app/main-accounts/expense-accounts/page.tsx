"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_EXPENSE_ACCOUNTS, ExpenseAccount } from "@/lib/initialData";
import { CascadeDeleteModal, useCascadeDelete } from "@/components/CascadeDeleteModal";
import {
  Layers,
  Plus,
  Search,
  Pen,
  Trash2,
  CheckCircle2,
  X,
  Lock,
} from "lucide-react";

export default function ExpenseAccountsPage() {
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
  const [accounts, setAccounts] = useState<ExpenseAccount[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<ExpenseAccount | null>(null);
  const [formData, setFormData] = useState({
    accountCode: "",
    name: "",
    description: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });
  const [alertNotice, setAlertNotice] = useState<string | null>(null);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const loadExpensesFromMysql = () => {
    fetch("/api/expense-accounts", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setAccounts(res.data);
      })
      .catch((e) => console.error(e));
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("erp_master_expense_accounts");
      if (stored) setAccounts(JSON.parse(stored));
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    loadExpensesFromMysql();

    const handleSync = () => loadExpensesFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("erp_master_expense_accounts", JSON.stringify(accounts));
    }
  }, [accounts, mounted]);

  const filtered = accounts.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      a.accountCode.toLowerCase().includes(q) ||
      (a.description || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingAcc(null);
    setFormData({
      accountCode: `50${accounts.length + 1}0-NEW-COST`,
      name: "",
      description: "",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (acc: ExpenseAccount) => {
    setEditingAcc(acc);
    setFormData({
      accountCode: acc.accountCode,
      name: acc.name,
      description: acc.description,
      status: acc.status,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.accountCode.trim()) return;

    if (editingAcc) {
      const updated = { ...editingAcc, ...formData };
      setAccounts((prev) =>
        prev.map((a) => (a.id === editingAcc.id ? updated : a))
      );
      fetch("/api/expense-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      }).catch((e) => console.error("MySQL expense save error:", e));
      showAlert(`Updated expense account "${formData.name}" in MySQL`);
    } else {
      const newAcc: ExpenseAccount = {
        id: `exp-${Date.now().toString(36)}`,
        ...formData,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setAccounts((prev) => [newAcc, ...prev]);
      fetch("/api/expense-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAcc),
      }).catch((e) => console.error("MySQL expense save error:", e));
      showAlert(`Added expense account "${formData.name}" to MySQL`);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (acc: ExpenseAccount) => {
    requestDelete({
      entityLabel: "Expense Account",
      itemName: acc.name,
      endpoint: "/api/expense-accounts",
      id: acc.id,
      onSuccess: () => {
        setAccounts((prev) => prev.filter((item) => item.id !== acc.id));
        showAlert(`Deleted expense account "${acc.name}" from MySQL`);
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
          Your role is not authorized to configure chart-of-accounts expense categories.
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
            <Layers className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Expense Account Setup</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Operational cost centers, interchange fee ledger accounts and banking expense codes.
          </p>
        </div>
        <div>
          {canEdit("MAIN_ACCOUNTS") ? (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expense Account</span>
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
            placeholder="Search account code, title..."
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

      {/* Accounts Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Account Code</th>
                <th className="py-3 px-4">Expense Title</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-muted text-xs">
                    No expense accounts found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((acc) => (
                  <tr key={acc.id} className="hover:bg-canvas-subtle/60 transition">
                    <td className="py-3 px-4 font-mono font-bold text-ink">{acc.accountCode}</td>
                    <td className="py-3 px-4 font-bold text-ink">{acc.name}</td>
                    <td className="py-3 px-4 text-ink-muted">{acc.description}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          acc.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                        }`}
                      >
                        {acc.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted">{acc.createdAt}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {canEdit("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleOpenEdit(acc)}
                          className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                          title="Edit Account"
                        >
                          <Pen className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleDelete(acc)}
                          className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete Account"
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
                {editingAcc ? "Edit Expense Account" : "Add Expense Account"}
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
                <label className="block text-xs font-bold text-ink mb-1">GL Account Code</label>
                <input
                  type="text"
                  required
                  placeholder="5010-GATEWAY-FEES"
                  value={formData.accountCode}
                  onChange={(e) => setFormData({ ...formData, accountCode: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Expense Account Title</label>
                <input
                  type="text"
                  required
                  placeholder="Payment Processor & Interchange Costs"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Accounting categorization and tax deductible notes..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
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
                  {editingAcc ? "Save Changes" : "Save Expense Account"}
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
