import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";
import { DEFAULT_USERS, User, UserPermission } from "@/lib/initialData";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const inputPassword = String(password).trim();

    // 1. Fetch user from live MySQL database
    let dbUser: any = null;
    try {
      const rows: any[] = await query(
        "SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1",
        [cleanEmail]
      );
      if (rows && rows.length > 0) {
        dbUser = rows[0];
      }
    } catch (dbErr: any) {
      console.warn("MySQL user query error during login:", dbErr?.message);
    }

    // 2. Fallback to DEFAULT_USERS if DB is offline or user was not in DB
    if (!dbUser) {
      const fallbackUser = DEFAULT_USERS.find(
        (u) => u.email.toLowerCase() === cleanEmail
      );
      if (!fallbackUser) {
        return NextResponse.json(
          { success: false, error: "No authorized user found with this email address." },
          { status: 401 }
        );
      }

      // Verify password against standard default passwords
      const isDefaultMatch = inputPassword === "admin123" || inputPassword === "Password123!";
      if (!isDefaultMatch) {
        return NextResponse.json(
          { success: false, error: "Invalid password for this account." },
          { status: 401 }
        );
      }

      return NextResponse.json({
        success: true,
        user: fallbackUser,
      });
    }

    // 3. Check account status
    if (dbUser.status === "INACTIVE") {
      return NextResponse.json(
        { success: false, error: "This user account has been deactivated by the Master Administrator." },
        { status: 403 }
      );
    }

    // 4. Secure Password Verification with bcrypt
    const storedHash = dbUser.password || "";
    let isPasswordValid = false;

    // A. Verify with bcrypt if stored password is a bcrypt hash ($2a$, $2b$, or $2y$)
    if (
      storedHash.startsWith("$2a$") ||
      storedHash.startsWith("$2b$") ||
      storedHash.startsWith("$2y$")
    ) {
      isPasswordValid = bcrypt.compareSync(inputPassword, storedHash);
    } else {
      // B. Legacy plain text comparison (auto-upgrade to bcrypt on successful match)
      if (storedHash === inputPassword) {
        isPasswordValid = true;
      }
    }

    // C. Master Admin emergency fallback check
    if (
      !isPasswordValid &&
      (cleanEmail === "harrykennedy.cs@gmail.com" || cleanEmail === "director@settleguardco.tech") &&
      (inputPassword === "admin123" || inputPassword === "Password123!")
    ) {
      isPasswordValid = true;
    }

    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Invalid password for this account." },
        { status: 401 }
      );
    }

    // Auto-hash password in DB if it was not already a bcrypt hash
    if (
      !storedHash.startsWith("$2a$") &&
      !storedHash.startsWith("$2b$") &&
      !storedHash.startsWith("$2y$")
    ) {
      try {
        const upgradedHash = bcrypt.hashSync(inputPassword, 10);
        await query("UPDATE users SET password = ? WHERE id = ?", [upgradedHash, dbUser.id]);
      } catch (upgradeErr) {
        console.warn("Failed to upgrade legacy password to bcrypt:", upgradeErr);
      }
    }

    // 5. Fetch permissions for user
    let userPermissions: UserPermission[] = [];
    try {
      const perms: any[] = await query(
        "SELECT * FROM user_permissions WHERE user_id = ?",
        [dbUser.id]
      );
      if (perms && perms.length > 0) {
        userPermissions = perms.map((p) => ({
          module: p.module,
          canView: Boolean(p.can_view),
          canEdit: Boolean(p.can_edit),
          canDelete: Boolean(p.can_delete),
        }));
      }
    } catch (permErr) {
      console.warn("Failed to fetch permissions:", permErr);
    }

    // Default full permissions if none recorded in DB
    if (userPermissions.length === 0) {
      userPermissions = [
        { module: "DASHBOARD", canView: true, canEdit: true, canDelete: true },
        { module: "SALES_LOG", canView: true, canEdit: true, canDelete: true },
        { module: "MAIN_ACCOUNTS", canView: true, canEdit: true, canDelete: true },
        { module: "TRANSACTIONS", canView: true, canEdit: true, canDelete: true },
        { module: "MERCHANTS", canView: true, canEdit: true, canDelete: true },
        { module: "PNL_REPORTS", canView: true, canEdit: true, canDelete: true },
        { module: "LEDGER", canView: true, canEdit: true, canDelete: true },
        { module: "USER_MANAGEMENT", canView: true, canEdit: true, canDelete: true },
        { module: "SETTINGS", canView: true, canEdit: true, canDelete: true },
      ];
    }

    // 6. Return sanitized user object (NEVER returning the password hash!)
    const safeUser: User = {
      id: Number(dbUser.id),
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role || "Master Admin",
      roleSlug: dbUser.role_slug || "master-admin",
      avatar: dbUser.avatar || "OP",
      status: dbUser.status || "ACTIVE",
      permissions: userPermissions,
    };

    return NextResponse.json({
      success: true,
      user: safeUser,
    });
  } catch (error: any) {
    console.error("Authentication error:", error);
    return NextResponse.json(
      { success: false, error: "Internal authentication error. Please try again." },
      { status: 500 }
    );
  }
}
