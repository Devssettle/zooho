"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { User, UserPermission } from "@/lib/initialData";
import {
  ShieldCheck,
  UserPlus,
  Lock,
  PenLine,
  SlidersVertical,
  CheckCircle2,
  Trash2,
  KeyRound,
  X,
  Eye,
  EyeOff,
} from "lucide-react";

const ALL_MODULES = [
  { id: "DASHBOARD", name: "Executive Dashboard", desc: "Top-level liquidity & trajectory charts" },
  { id: "SALES_LOG", name: "Sales Log & Vouchers", desc: "Inbound payments & double-entry ledger" },
  { id: "MAIN_ACCOUNTS", name: "Main Accounts Registry", desc: "Companies, banks, processors, clients & payout rails" },
  { id: "TRANSACTIONS", name: "Transaction Settlements", desc: "Batch disbursements and bank settlement lines" },
  { id: "MERCHANTS", name: "Merchant Detailing", desc: "Merchant underwriting and portal access" },
  { id: "PNL_REPORTS", name: "P&L Financial Reports", desc: "Profit & Loss statements and gross margin analysis" },
  { id: "LEDGER", name: "Double-Entry General Ledger", desc: "Audit trails, debit/credit accounting logs" },
  { id: "USER_MANAGEMENT", name: "User Management", desc: "Operator credentials, role assignments, root access" },
  { id: "SETTINGS", name: "Console Settings", desc: "System parameters, timers and security protocols" },
];

export default function UsersPage() {
  const {
    user,
    allUsers,
    addNewUser,
    updateUserPermissions,
    updateUserStatus,
    updateUserPassword,
    deleteUser,
  } = useAuth();

  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [editingPermissionsUser, setEditingPermissionsUser] = useState<User | null>(null);
  const [editingPasswordUser, setEditingPasswordUser] = useState<User | null>(null);

  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    role: "Finance Manager",
    password: "",
  });

  const [newPassword, setNewPassword] = useState("");
  const [permissionsMatrix, setPermissionsMatrix] = useState<UserPermission[]>([]);
  const [alertNotice, setAlertNotice] = useState<string | null>(null);

  const showAlert = (msg: string) => {
    setAlertNotice(msg);
    setTimeout(() => setAlertNotice(null), 3000);
  };

  const isMasterAdmin = user?.roleSlug === "master-admin";

  if (!isMasterAdmin) {
    return (
      <div className="bg-canvas border border-ink-border rounded-xl p-10 max-w-lg mx-auto text-center shadow-sm my-12">
        <div className="w-12 h-12 rounded-xl bg-canvas-subtle text-ink-muted flex items-center justify-center mx-auto mb-3 border border-ink-border">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
          Master Admin Access Required
        </h3>
        <p className="text-xs text-ink-muted mt-1">
          Only operators authenticated with Master Administrator root permissions can manage console users.
        </p>
      </div>
    );
  }

  const handleOpenAddUser = () => {
    setNewUserForm({
      name: "",
      email: "",
      role: "Finance Manager",
      password: "Password123!",
    });
    setIsAddUserOpen(true);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.email.trim()) return;

    const initialPermissions: UserPermission[] = ALL_MODULES.map((m) => ({
      module: m.id as any,
      canView: true,
      canEdit: newUserForm.role !== "Merchant Portal User" && newUserForm.role !== "Support Agent",
      canDelete: false,
    }));

    const roleSlug = newUserForm.role.toLowerCase().replace(/\s+/g, "-");
    const initials = newUserForm.name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    const newUserObj: User = {
      id: Date.now(),
      name: newUserForm.name.trim(),
      email: newUserForm.email.trim().toLowerCase(),
      role: newUserForm.role,
      roleSlug,
      avatar: initials || "OP",
      status: "ACTIVE",
      permissions: initialPermissions,
    };

    addNewUser(newUserObj, newUserForm.password);
    setIsAddUserOpen(false);
    showAlert(`Created new operator "${newUserObj.name}"`);
  };

  const handleOpenPermissions = (u: User) => {
    setEditingPermissionsUser(u);
    const existing = u.permissions || [];
    const merged: UserPermission[] = ALL_MODULES.map((m) => {
      const found = existing.find((p) => p.module === m.id);
      return (
        found || {
          module: m.id as any,
          canView: false,
          canEdit: false,
          canDelete: false,
        }
      );
    });
    setPermissionsMatrix(merged);
  };

  const handleTogglePermission = (moduleName: string, field: "canView" | "canEdit" | "canDelete") => {
    setPermissionsMatrix((prev) =>
      prev.map((item) => {
        if (item.module === moduleName) {
          const newVal = !item[field];
          // If unchecking canView, uncheck edit and delete too
          if (field === "canView" && !newVal) {
            return { ...item, canView: false, canEdit: false, canDelete: false };
          }
          // If checking edit or delete, ensure canView is on
          if ((field === "canEdit" || field === "canDelete") && newVal) {
            return { ...item, [field]: true, canView: true };
          }
          return { ...item, [field]: newVal };
        }
        return item;
      })
    );
  };

  const handleSavePermissions = () => {
    if (!editingPermissionsUser) return;
    updateUserPermissions(editingPermissionsUser.id, permissionsMatrix);
    setEditingPermissionsUser(null);
    showAlert(`Permissions updated for "${editingPermissionsUser.name}"`);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPasswordUser || !newPassword.trim()) return;
    updateUserPassword(editingPasswordUser.email, newPassword.trim());
    setEditingPasswordUser(null);
    setNewPassword("");
    showAlert(`Password updated for "${editingPasswordUser.name}"`);
  };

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
            <ShieldCheck className="w-5 h-5 text-brand" />
            <h1 className="text-xl font-black text-ink uppercase tracking-tight">
              User Management & Permissions
            </h1>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Console operator credentials, granular module permissions and security roles.
          </p>
        </div>
        <div>
          <button
            onClick={handleOpenAddUser}
            className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite / Create New User</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-canvas border border-ink-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Operator / Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Access Scope</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-border">
              {allUsers.map((u) => {
                const isRoot = u.roleSlug === "master-admin";
                const isCurrent = user?.id === u.id;

                return (
                  <tr key={u.id} className="hover:bg-canvas-subtle/60 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="h-8 w-8 rounded-lg bg-ink text-canvas font-bold text-xs flex items-center justify-center shrink-0">
                          {u.avatar || "OP"}
                        </div>
                        <div>
                          <div className="font-bold text-ink flex items-center space-x-1.5">
                            <span>{u.name}</span>
                            {isCurrent && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-brand-light text-brand">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-ink-muted text-[11px]">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-ink bg-canvas-subtle px-2 py-0.5 rounded border border-ink-border text-[11px]">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {isRoot ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                          Full Unrestricted Root Access
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-canvas-subtle border border-ink-border text-ink-muted">
                          {(u.permissions || []).filter((p) => p.canView).length} / 9 Modules Authorized
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => {
                          if (isRoot) return;
                          updateUserStatus(u.id, u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
                          showAlert(`Toggled status for "${u.name}"`);
                        }}
                        disabled={isRoot}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition ${
                          u.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                        } disabled:opacity-80 disabled:cursor-not-allowed`}
                      >
                        {u.status}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      {!isRoot && (
                        <button
                          onClick={() => handleOpenPermissions(u)}
                          className="p-1 text-ink-muted hover:text-brand hover:bg-brand-light rounded transition"
                          title="Configure Module Permissions"
                        >
                          <SlidersVertical className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setEditingPasswordUser(u)}
                        className="p-1 text-ink-muted hover:text-ink hover:bg-canvas-subtle rounded transition"
                        title="Change Account Password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      {!isRoot && (
                        <button
                          onClick={() => {
                            if (!confirm(`Delete user account "${u.name}"?`)) return;
                            deleteUser(u.id);
                            showAlert(`Deleted user "${u.name}"`);
                          }}
                          className="p-1 text-ink-muted hover:text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete User"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permissions Matrix Modal */}
      {editingPermissionsUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <div>
                <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
                  Module Permissions Matrix
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Operator: <strong>{editingPermissionsUser.name}</strong> ({editingPermissionsUser.role})
                </p>
              </div>
              <button
                onClick={() => setEditingPermissionsUser(null)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-canvas-subtle border-b border-ink-border text-ink-muted uppercase tracking-wider text-[10px] font-bold">
                  <tr>
                    <th className="py-2.5 px-3 text-left">ERP Module</th>
                    <th className="py-2.5 px-3 text-center w-20">View</th>
                    <th className="py-2.5 px-3 text-center w-20">Edit</th>
                    <th className="py-2.5 px-3 text-center w-20">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-border">
                  {ALL_MODULES.map((mod) => {
                    const row = permissionsMatrix.find((p) => p.module === mod.id) || {
                      module: mod.id as any,
                      canView: false,
                      canEdit: false,
                      canDelete: false,
                    };

                    return (
                      <tr key={mod.id} className="hover:bg-canvas-subtle/50 transition">
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-ink">{mod.name}</div>
                          <div className="text-[10px] text-ink-muted">{mod.desc}</div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={row.canView}
                            onChange={() => handleTogglePermission(mod.id, "canView")}
                            className="rounded border-ink-border text-brand focus:ring-brand h-4 w-4"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={row.canEdit}
                            onChange={() => handleTogglePermission(mod.id, "canEdit")}
                            className="rounded border-ink-border text-brand focus:ring-brand h-4 w-4"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={row.canDelete}
                            onChange={() => handleTogglePermission(mod.id, "canDelete")}
                            className="rounded border-ink-border text-brand focus:ring-brand h-4 w-4"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-ink-border">
              <button
                type="button"
                onClick={() => setEditingPermissionsUser(null)}
                className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
              >
                Save Permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {editingPasswordUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
                Change Password: {editingPasswordUser.name}
              </h3>
              <button
                onClick={() => setEditingPasswordUser(null)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1">New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter new account password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-ink-border">
                <button
                  type="button"
                  onClick={() => setEditingPasswordUser(null)}
                  className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New User Modal */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas border border-ink-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-ink-border">
              <h3 className="text-sm font-bold text-ink uppercase tracking-wider">
                Create New Console Operator
              </h3>
              <button
                onClick={() => setIsAddUserOpen(false)}
                className="text-ink-muted hover:text-ink p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="jane.doe@company.com"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Operator Role</label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium focus:outline-none focus:border-brand"
                >
                  <option value="Finance Manager">Finance Manager</option>
                  <option value="Merchant Portal User">Merchant Portal User</option>
                  <option value="Compliance Auditor">Compliance Auditor</option>
                  <option value="Billing Specialist">Billing Specialist</option>
                  <option value="Support Agent">Support Agent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-mono focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-ink-border">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="text-xs font-semibold px-4 py-2 rounded-lg border border-ink-border text-ink hover:bg-canvas-subtle transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
