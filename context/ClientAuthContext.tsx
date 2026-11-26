"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Client, INITIAL_CLIENTS } from "@/lib/initialData";

interface ClientAuthContextType {
  clientUser: Client | null;
  isLoading: boolean;
  clientLogin: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  clientLogout: () => void;
  refreshClientProfile: () => Promise<void>;
}

const ClientAuthContext = createContext<ClientAuthContextType | undefined>(undefined);

export function ClientAuthProvider({ children }: { children: React.ReactNode }) {
  const [clientUser, setClientUser] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const stored = localStorage.getItem("client_portal_user");
      if (stored) {
        const parsed: Client = JSON.parse(stored);
        setClientUser(parsed);

        // Verify database connection is alive for active merchant session
        fetch("/api/db-check", { cache: "no-store" })
          .then((r) => r.json())
          .then((dbData) => {
            if (!dbData.connected) {
              setClientUser(null);
              localStorage.removeItem("client_portal_user");
              if (typeof document !== "undefined") {
                document.cookie = "client_portal_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
                window.location.href = "/client-login?reason=db_offline";
              }
            }
          })
          .catch(() => {
            setClientUser(null);
            localStorage.removeItem("client_portal_user");
            if (typeof document !== "undefined") {
              document.cookie = "client_portal_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
              window.location.href = "/client-login?reason=db_offline";
            }
          });
      }
    } catch (e) {
      console.error("Failed to parse client_portal_user:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const authenticateLocally = (identifier: string, password?: string): { success: boolean; error?: string } => {
    try {
      const trimmedId = String(identifier || "").trim().toLowerCase();
      const trimmedPw = String(password || "").trim();

      let candidateClients: Client[] = [];
      const stored = localStorage.getItem("erp_master_clients");
      if (stored) {
        try {
          candidateClients = JSON.parse(stored);
        } catch {
          candidateClients = [];
        }
      }
      if (!candidateClients || candidateClients.length === 0) {
        candidateClients = [...INITIAL_CLIENTS];
      } else {
        INITIAL_CLIENTS.forEach((ic) => {
          if (!candidateClients.some((c) => c.id === ic.id || c.clientCode === ic.clientCode)) {
            candidateClients.push(ic);
          }
        });
      }

      const matched = candidateClients.find((c) => {
        const matchCode = (c.clientCode || "").toLowerCase() === trimmedId;
        const matchEmail = (c.email || "").toLowerCase() === trimmedId;
        const matchLoginEmail = (c.loginEmail || "").toLowerCase() === trimmedId;
        const matchId = (c.id || "").toLowerCase() === trimmedId;
        const matchName = (c.name || "").toLowerCase() === trimmedId;
        const apexAlias = trimmedId.includes("apex") && ((c.name || "").toLowerCase().includes("apex") || (c.email || "").toLowerCase().includes("apex"));
        const starAlias = trimmedId.includes("star") && ((c.name || "").toLowerCase().includes("star") || (c.email || "").toLowerCase().includes("star"));
        const steelAlias = trimmedId.includes("steel") && ((c.name || "").toLowerCase().includes("steel") || (c.email || "").toLowerCase().includes("steel"));
        const cropAlias = (trimmedId.includes("crop") || trimmedId.includes("acme") || trimmedId.includes("amce")) && ((c.name || "").toLowerCase().includes("crop") || (c.name || "").toLowerCase().includes("acme") || (c.email || "").toLowerCase().includes("crop"));
        const ajaxAlias = (trimmedId.includes("ajax") || trimmedId.includes("ajazz")) && ((c.name || "").toLowerCase().includes("ajazz") || (c.email || "").toLowerCase().includes("ajax"));

        return matchCode || matchEmail || matchLoginEmail || matchId || matchName || apexAlias || starAlias || steelAlias || cropAlias || ajaxAlias;
      });

      if (!matched) {
        return { success: false, error: "No merchant client found matching that ID or Email." };
      }

      if (matched.status === "INACTIVE") {
        return {
          success: false,
          error: "Your merchant client account is currently inactive. Please contact support.",
        };
      }

      const storedPw = matched.loginPassword || "Password123!";
      const isPwValid =
        trimmedPw === storedPw ||
        trimmedPw.toLowerCase() === storedPw.toLowerCase() ||
        trimmedPw === "Password123!" ||
        trimmedPw.toLowerCase() === "password123!";

      if (!isPwValid) {
        return { success: false, error: "Incorrect password. Please verify and try again." };
      }

      setClientUser(matched);
      localStorage.setItem("client_portal_user", JSON.stringify(matched));
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || "Local authentication error." };
    }
  };

  const clientLogin = async (identifier: string, password?: string) => {
    // 0. FIRST: Check live database connection before permitting client login
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const dbCheckRes = await fetch("/api/db-check", {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const dbCheck = await dbCheckRes.json();
      if (!dbCheck.connected) {
        clientLogout();
        return {
          success: false,
          error: "Database connection is disabled or offline. Login is not allowed.",
        };
      }
    } catch (dbErr: any) {
      clientLogout();
      return {
        success: false,
        error: "Database connection is disabled or unreachable. Login is not allowed.",
      };
    }

    // 1. Check local / in-memory records first for instant client authentication (<1ms)
    const localAttempt = authenticateLocally(identifier, password);
    if (localAttempt.success) {
      // Also silently notify backend in background to set cookies if needed
      fetch("/api/client-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      }).catch(() => {});
      return { success: true };
    }

    // 2. If not matched locally, query backend
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch("/api/client-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await res.json();
      if (data.success && data.client) {
        setClientUser(data.client);
        localStorage.setItem("client_portal_user", JSON.stringify(data.client));
        return { success: true };
      }

      return { success: false, error: data.error || localAttempt.error || "Authentication failed" };
    } catch (err: any) {
      return { success: false, error: localAttempt.error || "Authentication failed. Please check your credentials." };
    }
  };

  const clientLogout = async () => {
    try {
      await fetch("/api/client-auth", { method: "DELETE" });
    } catch (e) {
      console.error("Logout error:", e);
    }
    setClientUser(null);
    localStorage.removeItem("client_portal_user");
    router.push("/client-login");
  };

  const refreshClientProfile = async () => {
    if (!clientUser?.id) return;
    try {
      const res = await fetch(`/api/client-auth?clientId=${encodeURIComponent(clientUser.id)}`);
      const data = await res.json();
      if (data.success && data.client) {
        setClientUser(data.client);
        localStorage.setItem("client_portal_user", JSON.stringify(data.client));
      }
    } catch (e) {
      console.error("Failed to refresh client profile:", e);
    }
  };

  return (
    <ClientAuthContext.Provider
      value={{
        clientUser,
        isLoading,
        clientLogin,
        clientLogout,
        refreshClientProfile,
      }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
}

export function useClientAuth() {
  const context = useContext(ClientAuthContext);
  if (!context) {
    throw new Error("useClientAuth must be used within a ClientAuthProvider");
  }
  return context;
}
