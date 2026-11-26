"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Search, ChevronDown, Check, X } from "lucide-react";
import { Client } from "@/lib/initialData";

interface ClientSearchSelectorProps {
  clients: Client[];
  selectedClientId: string;
  onSelect: (client: Client | null) => void;
  placeholder?: string;
  allowClear?: boolean;
  includeAllOption?: boolean;
  allOptionLabel?: string;
  className?: string;
  label?: string;
}

export default function ClientSearchSelector({
  clients,
  selectedClientId,
  onSelect,
  placeholder = "-- Select Registered Client --",
  allowClear = true,
  includeAllOption = false,
  allOptionLabel = "All Clients",
  className = "",
}: ClientSearchSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || null;
  }, [clients, selectedClientId]);

  // Filter clients based on user search term
  const filteredClients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const name = (c.name || "").toLowerCase();
      const code = (c.clientCode || "").toLowerCase();
      const email = (c.email || "").toLowerCase();
      const phone = (c.phone || "").toLowerCase();
      return (
        name.includes(q) ||
        code.includes(q) ||
        email.includes(q) ||
        phone.includes(q)
      );
    });
  }, [clients, searchTerm]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm("");
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // ESC to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger Button */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-xs px-3 py-2 rounded-lg border border-ink-border bg-canvas-subtle text-ink font-medium flex items-center justify-between cursor-pointer hover:border-brand/60 focus-within:border-brand transition shadow-2xs select-none"
      >
        <div className="flex items-center space-x-2 truncate pr-2">
          {includeAllOption && selectedClientId === "ALL" ? (
            <span className="font-bold text-ink">{allOptionLabel}</span>
          ) : selectedClient ? (
            <span className="font-bold text-ink truncate">{selectedClient.name}</span>
          ) : (
            <span className="text-ink-muted">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center space-x-1 shrink-0 text-ink-muted">
          {allowClear && selectedClient && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(null);
                setIsOpen(false);
              }}
              className="p-0.5 hover:text-ink rounded transition"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-brand" : ""
            }`}
          />
        </div>
      </div>

      {/* Dropdown Menu with Search Bar */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-canvas border border-ink-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Search Input Bar */}
          <div className="p-2 border-b border-ink-border bg-canvas-subtle/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Type to search clients..."
                className="w-full text-xs pl-8 pr-7 py-1.5 rounded-md border border-ink-border bg-canvas text-ink font-medium focus:outline-none focus:border-brand shadow-xs placeholder:text-ink-muted"
                onClick={(e) => e.stopPropagation()}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchTerm("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* List of Clients */}
          <div className="max-h-56 overflow-y-auto p-1 divide-y divide-ink-border/30">
            {/* "All Clients" Option if configured */}
            {includeAllOption && (
              <button
                type="button"
                onClick={() => {
                  onSelect({ id: "ALL", name: allOptionLabel } as any);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between transition ${
                  selectedClientId === "ALL"
                    ? "bg-brand-light text-brand font-bold"
                    : "text-ink hover:bg-canvas-subtle"
                }`}
              >
                <span>{allOptionLabel}</span>
                {selectedClientId === "ALL" && <Check className="w-3.5 h-3.5 text-brand" />}
              </button>
            )}

            {/* Empty/Unassigned Option */}
            {allowClear && !includeAllOption && (
              <button
                type="button"
                onClick={() => {
                  onSelect(null);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between text-ink-muted hover:text-ink hover:bg-canvas-subtle transition ${
                  !selectedClientId ? "font-bold text-ink" : ""
                }`}
              >
                <span>-- Select Registered Client / None --</span>
                {!selectedClientId && <Check className="w-3.5 h-3.5 text-brand" />}
              </button>
            )}

            {/* Filtered Clients */}
            {filteredClients.length > 0 ? (
              filteredClients.map((client) => {
                const isSelected = client.id === selectedClientId;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      onSelect(client);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-lg flex items-center justify-between transition ${
                      isSelected
                        ? "bg-brand-light text-brand font-bold"
                        : "text-ink hover:bg-canvas-subtle"
                    }`}
                  >
                    <span className="truncate">{client.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-brand shrink-0 ml-2" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-xs text-ink-muted">
                No registered clients found matching &ldquo;{searchTerm}&rdquo;
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
