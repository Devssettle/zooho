"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_USERS, User, UserPermission } from "@/lib/initialData";

interface AuthContextType {
  user: User | null;
  allUsers: User[];
  isLoading: boolean;
  sessionStart: number | null;
  lastActivity: number;
  timelineRemainingMs: number;
  inactivityRemainingMs: number;
  isIdleWarningVisible: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: (reason?: string) => void;
  resetInactivityTimer: () => void;
  canView: (module: string) => boolean;
  canEdit: (module: string) => boolean;
  canDelete: (module: string) => boolean;
  updateUserPermissions: (userId: number, permissions: UserPermission[]) => void;
  addNewUser: (user: User, password?: string) => void;
  updateUserStatus: (userId: number, status: "ACTIVE" | "INACTIVE") => void;
  updateUserPassword: (email: string, password?: string) => void;
  deleteUser: (userId: number) => void;
}

const REVOKED_EMAILS = ["harrykennedy.cs@gmail.com"];

export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return "0m 0s";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
  }
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEPRECATED_USERS = [
  "admin@internal.corp",
  "a.wright@internal.corp",
  "smartinez@apexlogistics.com",
  "d.chen@compliance-audit.org",
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>(DEFAULT_USERS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionStart, setSessionStart] = useState<number | null>(null);
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const [timelineRemainingMs, setTimelineRemainingMs] = useState<number>(28800000);
  const [inactivityRemainingMs, setInactivityRemainingMs] = useState<number>(1800000);
  const [isIdleWarningVisible, setIsIdleWarningVisible] = useState<boolean>(false);
  const router = useRouter();

  // Initialize Auth state from localStorage
  useEffect(() => {
    try {
      const storedUsersRaw = localStorage.getItem("erp_system_users");
      let currentUsers = DEFAULT_USERS;
      if (storedUsersRaw) {
        try {
          const parsed: User[] = JSON.parse(storedUsersRaw).filter(
            (u: any) => !DEPRECATED_USERS.includes((u.email || "").toLowerCase().trim()) &&
              !REVOKED_EMAILS.includes((u.email || "").toLowerCase().trim())
          );
          if (!parsed.some((u) => u.email.toLowerCase() === "director@settleguardco.tech")) {
            parsed.push(DEFAULT_USERS[0]);
          }
          currentUsers = parsed;
          setAllUsers(parsed);
          localStorage.setItem("erp_system_users", JSON.stringify(parsed));
        } catch (e) {
          currentUsers = DEFAULT_USERS;
          setAllUsers(DEFAULT_USERS);
          localStorage.setItem("erp_system_users", JSON.stringify(DEFAULT_USERS));
        }
      } else {
        localStorage.setItem("erp_system_users", JSON.stringify(DEFAULT_USERS));
      }

      // Fetch latest users from MySQL database
      fetch("/api/users")
        .then((r) => r.json())
        .then((res) => {
          if (res.success && Array.isArray(res.data) && res.data.length > 0) {
            const activeUsers = res.data.filter((u: User) => !REVOKED_EMAILS.includes(u.email.toLowerCase().trim()));
            setAllUsers(activeUsers);
            try {
              localStorage.setItem("erp_system_users", JSON.stringify(activeUsers));
            } catch {}
          }
        })
        .catch(() => {});

      const authUserRaw = localStorage.getItem("erp_auth_user");
      if (authUserRaw) {
        try {
          const parsedUser = JSON.parse(authUserRaw);
          if (
            DEPRECATED_USERS.includes((parsedUser.email || "").toLowerCase().trim()) ||
            REVOKED_EMAILS.includes((parsedUser.email || "").toLowerCase().trim())
          ) {
            setUser(null);
            localStorage.removeItem("erp_auth_user");
            localStorage.removeItem("erp_session_start");
            localStorage.removeItem("erp_last_activity");
            if (typeof document !== "undefined") {
              document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
            }
          } else {
            const now = Date.now();
            const startStr = localStorage.getItem("erp_session_start");
            const activityStr = localStorage.getItem("erp_last_activity");
            const start = startStr ? parseInt(startStr, 10) : now;
            const activity = activityStr ? parseInt(activityStr, 10) : now;

            if (now - start >= 28800000) {
              setUser(null);
              localStorage.removeItem("erp_auth_user");
              localStorage.removeItem("erp_session_start");
              localStorage.removeItem("erp_last_activity");
              if (typeof document !== "undefined") {
                document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
                window.location.href = "/login?reason=timeline_expired";
              }
              setIsLoading(false);
              return;
            }

            if (now - activity >= 1800000) {
              setUser(null);
              localStorage.removeItem("erp_auth_user");
              localStorage.removeItem("erp_session_start");
              localStorage.removeItem("erp_last_activity");
              if (typeof document !== "undefined") {
                document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
                window.location.href = "/login?reason=inactivity";
              }
              setIsLoading(false);
              return;
            }

            const matchedUser = currentUsers.find((u) => u.id === parsedUser.id) || parsedUser;
            setUser(matchedUser);
            setSessionStart(start);
            setLastActivity(activity);
            setTimelineRemainingMs(Math.max(0, 28800000 - (now - start)));
            setInactivityRemainingMs(1800000);

            if (!startStr) localStorage.setItem("erp_session_start", start.toString());
            localStorage.setItem("erp_last_activity", now.toString());

            if (typeof document !== "undefined") {
              document.cookie = "erp_session=active; path=/; max-age=28800; SameSite=Lax";
            }

            // Verify live database connection for active session
            fetch("/api/db-check", { cache: "no-store" })
              .then((r) => r.json())
              .then((dbData) => {
                if (!dbData.connected) {
                  setUser(null);
                  localStorage.removeItem("erp_auth_user");
                  localStorage.removeItem("erp_session_start");
                  localStorage.removeItem("erp_last_activity");
                  if (typeof document !== "undefined") {
                    document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
                    window.location.href = "/login?reason=db_offline";
                  }
                }
              })
              .catch(() => {
                setUser(null);
                localStorage.removeItem("erp_auth_user");
                if (typeof document !== "undefined") {
                  document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
                  window.location.href = "/login?reason=db_offline";
                }
              });
          }
        } catch (e) {
          setUser(null);
          localStorage.removeItem("erp_auth_user");
          localStorage.removeItem("erp_session_start");
          localStorage.removeItem("erp_last_activity");
          if (typeof document !== "undefined") {
            document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
          }
        }
      } else {
        setUser(null);
        if (typeof document !== "undefined") {
          document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
        }
      }
    } catch (e) {
      console.error("Auth load error", e);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Activity event listener for inactivity timeout
  useEffect(() => {
    if (!user) return;
    let lastThrottledTime = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastThrottledTime > 2000) {
        lastThrottledTime = now;
        setLastActivity(now);
        setInactivityRemainingMs(1800000);
        setIsIdleWarningVisible(false);
        try {
          localStorage.setItem("erp_last_activity", now.toString());
        } catch (e) {}
      }
    };

    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel", "pointermove"];
    events.forEach((ev) => window.addEventListener(ev, handleActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
    };
  }, [user]);

  // Session tick countdown
  useEffect(() => {
    if (!user || !sessionStart) return;
    const interval = setInterval(() => {
      const now = Date.now();
      const timelineMs = Math.max(0, 28800000 - (now - sessionStart));
      setTimelineRemainingMs(timelineMs);
      if (timelineMs <= 0) {
        clearInterval(interval);
        logout("timeline_expired");
        return;
      }

      const inactivityMs = Math.max(0, 1800000 - (now - lastActivity));
      setInactivityRemainingMs(inactivityMs);
      if (inactivityMs <= 0) {
        clearInterval(interval);
        logout("inactivity");
        return;
      }

      if (inactivityMs <= 60000) {
        setIsIdleWarningVisible(true);
      } else {
        setIsIdleWarningVisible(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [user, sessionStart, lastActivity]);

  const login = async (email: string, password?: string) => {
    const requestedEmail = email.trim().toLowerCase();
    if (REVOKED_EMAILS.includes(requestedEmail)) {
      return { success: false, error: "This account is no longer authorized." };
    }
    // 1. FIRST: Check live database connection before permitting login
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
        logout("db_offline");
        return {
          success: false,
          error: "Database connection is disabled or offline. Login is not allowed.",
        };
      }
    } catch (dbErr: any) {
      logout("db_offline");
      return {
        success: false,
        error: "Database connection is disabled or unreachable. Login is not allowed.",
      };
    }

    // 2. Server-side bcrypt authentication
    try {
      const authRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const authData = await authRes.json();

      if (!authData.success) {
        return { success: false, error: authData.error || "Invalid login credentials." };
      }

      const authenticatedUser: User = authData.user;
      const now = Date.now();
      setUser(authenticatedUser);
      setSessionStart(now);
      setLastActivity(now);
      setTimelineRemainingMs(28800000);
      setInactivityRemainingMs(1800000);
      setIsIdleWarningVisible(false);

      localStorage.setItem("erp_auth_user", JSON.stringify(authenticatedUser));
      localStorage.setItem("erp_session_start", now.toString());
      localStorage.setItem("erp_last_activity", now.toString());

      if (typeof document !== "undefined") {
        document.cookie = "erp_session=active; path=/; max-age=28800; SameSite=Lax";
      }

      router.push("/sales-log");
      return { success: true };
    } catch (err: any) {
      console.warn("Server auth error, attempting fallback:", err);
      const cleanEmail = email.trim().toLowerCase();
      let foundUser =
        allUsers.find((u) => u.email.toLowerCase() === cleanEmail) ||
        DEFAULT_USERS.find((u) => u.email.toLowerCase() === cleanEmail);

      if (!foundUser) {
        return { success: false, error: "No authorized user found with this email address." };
      }

      const isDefault = password === "admin123" || password === "Password123!";
      if (!isDefault) {
        return { success: false, error: "Invalid password for this account." };
      }

      const now = Date.now();
      setUser(foundUser);
      setSessionStart(now);
      setLastActivity(now);
      setTimelineRemainingMs(28800000);
      setInactivityRemainingMs(1800000);
      setIsIdleWarningVisible(false);

      localStorage.setItem("erp_auth_user", JSON.stringify(foundUser));
      localStorage.setItem("erp_session_start", now.toString());
      localStorage.setItem("erp_last_activity", now.toString());

      if (typeof document !== "undefined") {
        document.cookie = "erp_session=active; path=/; max-age=28800; SameSite=Lax";
      }

      router.push("/sales-log");
      return { success: true };
    }
  };

  const logout = (reason?: string) => {
    setUser(null);
    setSessionStart(null);
    setIsIdleWarningVisible(false);

    localStorage.removeItem("erp_auth_user");
    localStorage.removeItem("erp_session_start");
    localStorage.removeItem("erp_last_activity");

    if (typeof document !== "undefined") {
      document.cookie = "erp_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    }

    if (reason === "inactivity") {
      window.location.href = "/login?reason=inactivity";
    } else if (reason === "timeline_expired") {
      window.location.href = "/login?reason=timeline_expired";
    } else if (reason === "db_offline") {
      window.location.href = "/login?reason=db_offline";
    } else {
      window.location.href = "/login";
    }
  };

  const resetInactivityTimer = () => {
    const now = Date.now();
    setLastActivity(now);
    setInactivityRemainingMs(1800000);
    setIsIdleWarningVisible(false);
    try {
      localStorage.setItem("erp_last_activity", now.toString());
    } catch (e) {}
  };

  const canView = (module: string): boolean => {
    if (!user) return false;
    if (user.roleSlug === "master-admin") return true;
    const perm = (user.permissions || []).find((p) => p.module === module);
    return !!perm && perm.canView;
  };

  const canEdit = (module: string): boolean => {
    if (!user) return false;
    if (user.roleSlug === "master-admin") return true;
    const perm = (user.permissions || []).find((p) => p.module === module);
    return !!perm && perm.canEdit;
  };

  const canDelete = (module: string): boolean => {
    if (!user) return false;
    if (user.roleSlug === "master-admin") return true;
    const perm = (user.permissions || []).find((p) => p.module === module);
    return !!perm && perm.canDelete;
  };

  const updateUserPermissions = (userId: number, permissions: UserPermission[]) => {
    const updated = allUsers.map((u) => (u.id === userId ? { ...u, permissions } : u));
    setAllUsers(updated);
    localStorage.setItem("erp_system_users", JSON.stringify(updated));
    if (user && user.id === userId) {
      const updatedCurrent = { ...user, permissions };
      setUser(updatedCurrent);
      localStorage.setItem("erp_auth_user", JSON.stringify(updatedCurrent));
    }
    fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updatePermissions", userId, permissions }),
    }).catch((e) => console.warn("Failed to sync permissions to DB:", e));
  };

  const addNewUser = (newUser: User, password?: string) => {
    const updated = [...allUsers, newUser];
    setAllUsers(updated);
    localStorage.setItem("erp_system_users", JSON.stringify(updated));
    fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        password: password || "Password123!",
        permissions: newUser.permissions,
      }),
    }).catch((e) => console.warn("Failed to sync new user to DB:", e));
  };

  const updateUserStatus = (userId: number, status: "ACTIVE" | "INACTIVE") => {
    const updated = allUsers.map((u) => (u.id === userId ? { ...u, status } : u));
    setAllUsers(updated);
    localStorage.setItem("erp_system_users", JSON.stringify(updated));
    if (user && user.id === userId) {
      const updatedCurrent = { ...user, status };
      setUser(updatedCurrent);
      localStorage.setItem("erp_auth_user", JSON.stringify(updatedCurrent));
    }
    fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateStatus", userId, status }),
    }).catch((e) => console.warn("Failed to sync status to DB:", e));
  };

  const updateUserPassword = (email: string, password?: string) => {
    if (!password) return;
    fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updatePassword", email, newPassword: password }),
    }).catch((e) => console.warn("Failed to sync password to DB:", e));
  };

  const deleteUser = (userId: number) => {
    const updated = allUsers.filter((u) => u.id !== userId);
    setAllUsers(updated);
    localStorage.setItem("erp_system_users", JSON.stringify(updated));
    fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", userId }),
    }).catch((e) => console.warn("Failed to delete user in DB:", e));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        allUsers,
        isLoading,
        sessionStart,
        lastActivity,
        timelineRemainingMs,
        inactivityRemainingMs,
        isIdleWarningVisible,
        login,
        logout,
        resetInactivityTimer,
        canView,
        canEdit,
        canDelete,
        updateUserPermissions,
        addNewUser,
        updateUserStatus,
        updateUserPassword,
        deleteUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
