"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_COMPANIES, Company } from "@/lib/initialData";
import { CascadeDeleteModal, useCascadeDelete } from "@/components/CascadeDeleteModal";
import {
  Building2,
  Plus,
  Search,
  Pen,
  Trash2,
  CheckCircle2,
  X,
  Lock,
} from "lucide-react";

export default function CompaniesPage() {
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
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    contactEmail: "",
    contactPhone: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });
  const [alertNotice, setAlertNotice] = useState<string | null>(null);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const loadCompaniesFromMysql = () => {
    fetch("/api/companies", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setCompanies(res.data);
      })
      .catch((e) => console.error(e));
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("erp_master_companies");
      if (stored) {
        setCompanies(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
    setMounted(true);

    loadCompaniesFromMysql();

    const handleSync = () => loadCompaniesFromMysql();
    window.addEventListener("erp_mysql_synced", handleSync);
    return () => window.removeEventListener("erp_mysql_synced", handleSync);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("erp_master_companies", JSON.stringify(companies));
    }
  }, [companies, mounted]);

  const filtered = companies.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      (c.code || "").toLowerCase().includes(q) ||
      (c.contactEmail || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingCompany(null);
    setFormData({
      code: `CORP-0${companies.length + 1}`,
      name: "",
      contactEmail: "",
      contactPhone: "",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (comp: Company) => {
    setEditingCompany(comp);
    setFormData({
      code: comp.code || "",
      name: comp.name || "",
      contactEmail: comp.contactEmail || "",
      contactPhone: comp.contactPhone || "",
      status: comp.status,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingCompany) {
      const updated = { ...editingCompany, ...formData };
      setCompanies((prev) =>
        prev.map((c) => (c.id === editingCompany.id ? updated : c))
      );
      fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      }).catch((e) => console.error("MySQL company save error:", e));
      showAlert(`Updated company "${formData.name}" in MySQL`);
    } else {
      const newComp: Company = {
        id: `comp-${Date.now().toString(36)}`,
        ...formData,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setCompanies((prev) => [newComp, ...prev]);
      fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newComp),
      }).catch((e) => console.error("MySQL company save error:", e));
      showAlert(`Added new company "${formData.name}" to MySQL`);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (comp: Company) => {
    requestDelete({
      entityLabel: "Company",
      itemName: comp.name,
      endpoint: "/api/companies",
      id: comp.id,
      onSuccess: () => {
        setCompanies((prev) => prev.filter((c) => c.id !== comp.id));
        showAlert(`Deleted company "${comp.name}" and related chain from MySQL`);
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
          Your role is not authorized to manage enterprise legal entities.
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
            <Building2 className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">Companies Setup</h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Registered corporate legal entities and parent holding company registry.
          </p>
        </div>
        <div>
          {canEdit("MAIN_ACCOUNTS") ? (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Company</span>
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
            placeholder="Search company name, code..."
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

      {/* Companies Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Entity Code</th>
                <th className="py-3 px-4">Company Name</th>
                <th className="py-3 px-4">Contact Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-ink-muted text-xs">
                    No corporate entities found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((comp) => (
                  <tr key={comp.id} className="hover:bg-canvas-subtle/60 transition">
                    <td className="py-3 px-4 font-mono font-bold text-ink">{comp.code}</td>
                    <td className="py-3 px-4 font-bold text-ink">{comp.name}</td>
                    <td className="py-3 px-4 font-mono text-ink-muted">{comp.contactEmail}</td>
                    <td className="py-3 px-4 text-ink-muted">{comp.contactPhone}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          comp.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                        }`}
                      >
                        {comp.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted">{comp.createdAt}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {canEdit("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleOpenEdit(comp)}
                          className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                          title="Edit Company"
                        >
                          <Pen className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete("MAIN_ACCOUNTS") && (
                        <button
                          onClick={() => handleDelete(comp)}
                          className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete Company"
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
                {editingCompany ? "Edit Corporate Entity" : "Add New Corporate Entity"}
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
                <label className="block text-xs font-bold text-ink mb-1">Company Code</label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle font-mono text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Legal Company Name</label>
                <input
                  type="text"
                  required
                  placeholder="Acme Financial LLC"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Contact Email</label>
                  <input
                    type="email"
                    placeholder="finance@acme.com"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 000-0000"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Entity Status</label>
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
                  {editingCompany ? "Save Changes" : "Create Company"}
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
