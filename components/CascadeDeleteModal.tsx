"use client";

import React, { useState, useCallback } from "react";
import { AlertTriangle, Trash2, X, ShieldAlert } from "lucide-react";

export interface CascadeDeleteTarget {
  entityLabel: string;
  itemName: string;
  endpoint: string;
  id: string;
  onSuccess: () => void;
}

interface PendingCascadeState {
  target: CascadeDeleteTarget;
  errorMessage: string;
  dependencyDetails: string[];
}

export function useCascadeDelete() {
  const [pending, setPending] = useState<PendingCascadeState | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [cascadeError, setCascadeError] = useState<string | null>(null);

  const requestDelete = useCallback(async (target: CascadeDeleteTarget) => {
    if (
      !confirm(
        `Are you sure you want to delete ${target.entityLabel} "${target.itemName}"?`
      )
    ) {
      return;
    }

    try {
      const separator = target.endpoint.includes("?") ? "&" : "?";
      const res = await fetch(
        `${target.endpoint}${separator}id=${encodeURIComponent(target.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));

      if (res.status === 409 && data.requiresCascade) {
        setAcknowledged(false);
        setCascadeError(null);
        setPending({
          target,
          errorMessage:
            data.error ||
            `Cannot delete ${target.entityLabel} "${target.itemName}" because related records exist.`,
          dependencyDetails: Array.isArray(data.dependencyDetails)
            ? data.dependencyDetails
            : [],
        });
        return;
      }

      if (!res.ok || !data.success) {
        alert(
          data.error ||
            `Failed to delete ${target.entityLabel} "${target.itemName}".`
        );
        return;
      }

      target.onSuccess();
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (err: any) {
      alert(
        `Network error while deleting ${target.entityLabel}: ${err?.message || "Unknown error"}`
      );
    }
  }, []);

  const confirmCascadeDelete = useCallback(async () => {
    if (!pending || !acknowledged || isDeleting) return;
    setIsDeleting(true);
    setCascadeError(null);

    try {
      const { target } = pending;
      const separator = target.endpoint.includes("?") ? "&" : "?";
      const res = await fetch(
        `${target.endpoint}${separator}id=${encodeURIComponent(target.id)}&cascade=true`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setCascadeError(
          data.error ||
            `Failed to cascade delete ${target.entityLabel} "${target.itemName}".`
        );
        return;
      }

      setPending(null);
      setAcknowledged(false);
      target.onSuccess();
      window.dispatchEvent(new Event("erp_mysql_synced"));
    } catch (err: any) {
      setCascadeError(
        `Network error during chain deletion: ${err?.message || "Unknown error"}`
      );
    } finally {
      setIsDeleting(false);
    }
  }, [pending, acknowledged, isDeleting]);

  const cancelCascade = useCallback(() => {
    if (isDeleting) return;
    setPending(null);
    setAcknowledged(false);
    setCascadeError(null);
  }, [isDeleting]);

  return {
    pendingCascade: pending,
    acknowledged,
    setAcknowledged,
    isDeleting,
    cascadeError,
    requestDelete,
    confirmCascadeDelete,
    cancelCascade,
  };
}

interface CascadeDeleteModalProps {
  pending: PendingCascadeState | null;
  acknowledged: boolean;
  onAcknowledgeChange: (val: boolean) => void;
  isDeleting: boolean;
  cascadeError: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function CascadeDeleteModal({
  pending,
  acknowledged,
  onAcknowledgeChange,
  isDeleting,
  cascadeError,
  onConfirm,
  onCancel,
}: CascadeDeleteModalProps) {
  if (!pending) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-canvas border border-red-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between pb-3 border-b border-ink-border">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-700 uppercase tracking-wider">
                Delete Blocked — Related Chain Detected
              </h3>
              <p className="text-[11px] text-ink-muted">
                {pending.target.entityLabel}:{" "}
                <span className="font-bold text-ink">{pending.target.itemName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="text-ink-muted hover:text-ink p-1 rounded-lg disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Box */}
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs space-y-2">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            <p className="font-semibold leading-relaxed">{pending.errorMessage}</p>
          </div>
          {pending.dependencyDetails.length > 0 && (
            <div className="pl-6 pt-1 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-700">
                Records in this chain that will be permanently deleted:
              </p>
              <ul className="list-disc list-inside text-xs text-red-800 space-y-0.5 font-medium">
                {pending.dependencyDetails.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
                <li>
                  {pending.target.entityLabel}:{" "}
                  <span className="font-bold">{pending.target.itemName}</span>
                </li>
              </ul>
            </div>
          )}
        </div>

        {cascadeError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-medium">
            {cascadeError}
          </div>
        )}

        {/* Acknowledgement Checkbox */}
        <label className="flex items-start space-x-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => onAcknowledgeChange(e.target.checked)}
            disabled={isDeleting}
            className="mt-0.5 h-4 w-4 rounded border-amber-400 text-red-600 focus:ring-red-500"
          />
          <span className="text-xs text-amber-950 font-medium leading-snug">
            I acknowledge this alert and agree to permanently delete{" "}
            <strong>{pending.target.itemName}</strong> along with{" "}
            <strong>all related chain data</strong> listed above. This action cannot be undone.
          </span>
        </label>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg border border-ink-border bg-canvas text-xs font-semibold text-ink hover:bg-canvas-subtle transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!acknowledged || isDeleting}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {isDeleting
                ? "Deleting Chain..."
                : "Acknowledge & Delete Entire Chain"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
