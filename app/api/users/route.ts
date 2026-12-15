import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";
import { DEFAULT_USERS, User, UserPermission } from "@/lib/initialData";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rawUsers: any[] = await query(`SELECT * FROM users ORDER BY id ASC`);
    const rawPerms: any[] = await query(`SELECT * FROM user_permissions`);

    if (!rawUsers || rawUsers.length === 0) {
      return NextResponse.json({ success: true, data: DEFAULT_USERS, fallback: true });
    }

    const permsByUser = new Map<number, UserPermission[]>();
    for (const p of rawPerms || []) {
      const uId = Number(p.user_id);
      if (!permsByUser.has(uId)) {
        permsByUser.set(uId, []);
      }
      permsByUser.get(uId)!.push({
        module: p.module,
        canView: Boolean(p.can_view),
        canEdit: Boolean(p.can_edit),
        canDelete: Boolean(p.can_delete),
      });
    }

    const users: User[] = rawUsers.filter((u: any) => String(u.email || "").toLowerCase() !== "harrykennedy.cs@gmail.com").map((u: any) => ({
      id: Number(u.id),
      name: u.name,
      email: u.email,
      role: u.role || "Master Admin",
      roleSlug: u.role_slug || "master-admin",
      avatar: u.avatar || "OP",
      status: u.status || "ACTIVE",
      permissions: permsByUser.get(Number(u.id)) || [
        { module: "DASHBOARD", canView: true, canEdit: true, canDelete: true },
        { module: "SALES_LOG", canView: true, canEdit: true, canDelete: true },
        { module: "MAIN_ACCOUNTS", canView: true, canEdit: true, canDelete: true },
        { module: "TRANSACTIONS", canView: true, canEdit: true, canDelete: true },
        { module: "MERCHANTS", canView: true, canEdit: true, canDelete: true },
        { module: "PNL_REPORTS", canView: true, canEdit: true, canDelete: true },
        { module: "LEDGER", canView: true, canEdit: true, canDelete: true },
        { module: "USER_MANAGEMENT", canView: true, canEdit: true, canDelete: true },
        { module: "SETTINGS", canView: true, canEdit: true, canDelete: true },
      ],
    }));

    return NextResponse.json({ success: true, data: users });
  } catch (error: any) {
    console.warn("GET /api/users MySQL error, fallback to DEFAULT_USERS:", error?.message);
    return NextResponse.json({ success: true, data: DEFAULT_USERS, fallback: true });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // Action 1: Create new user with bcrypt-hashed password
    if (action === "create") {
      const { name, email, role, password, permissions } = body;
      if (!name || !email) {
        return NextResponse.json({ success: false, error: "Name and email are required." }, { status: 400 });
      }

      const cleanEmail = String(email).trim().toLowerCase();
      const existing: any[] = await query("SELECT id FROM users WHERE LOWER(email) = ?", [cleanEmail]);
      if (existing && existing.length > 0) {
        return NextResponse.json({ success: false, error: "A user with this email already exists." }, { status: 400 });
      }

      // Strong bcrypt hash (10 rounds)
      const rawPassword = password || "Password123!";
      const hashedPassword = bcrypt.hashSync(rawPassword, 10);
      const roleSlug = (role || "finance-manager").toLowerCase().replace(/\s+/g, "-");
      const avatar = name
        .split(" ")
        .map((p: string) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "OP";

      const insertResult: any = await query(
        "INSERT INTO users (name, email, password, role, role_slug, avatar, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [name.trim(), cleanEmail, hashedPassword, role || "Finance Manager", roleSlug, avatar, "ACTIVE"]
      );

      const newUserId = insertResult.insertId;

      // Insert permissions
      if (Array.isArray(permissions) && permissions.length > 0) {
        for (const p of permissions) {
          await query(
            "INSERT INTO user_permissions (user_id, module, can_view, can_edit, can_delete) VALUES (?, ?, ?, ?, ?)",
            [newUserId, p.module, p.canView ? 1 : 0, p.canEdit ? 1 : 0, p.canDelete ? 1 : 0]
          );
        }
      }

      return NextResponse.json({ success: true, userId: newUserId });
    }

    // Action 2: Update password with bcrypt hash
    if (action === "updatePassword") {
      const { email, newPassword } = body;
      if (!email || !newPassword) {
        return NextResponse.json({ success: false, error: "Email and new password are required." }, { status: 400 });
      }

      const cleanEmail = String(email).trim().toLowerCase();
      const hashedPassword = bcrypt.hashSync(String(newPassword).trim(), 10);

      await query("UPDATE users SET password = ? WHERE LOWER(email) = ?", [hashedPassword, cleanEmail]);
      return NextResponse.json({ success: true });
    }

    // Action 3: Update user status
    if (action === "updateStatus") {
      const { userId, status } = body;
      await query("UPDATE users SET status = ? WHERE id = ?", [status, userId]);
      return NextResponse.json({ success: true });
    }

    // Action 4: Update user permissions
    if (action === "updatePermissions") {
      const { userId, permissions } = body;
      if (Array.isArray(permissions)) {
        await query("DELETE FROM user_permissions WHERE user_id = ?", [userId]);
        for (const p of permissions) {
          await query(
            "INSERT INTO user_permissions (user_id, module, can_view, can_edit, can_delete) VALUES (?, ?, ?, ?, ?)",
            [userId, p.module, p.canView ? 1 : 0, p.canEdit ? 1 : 0, p.canDelete ? 1 : 0]
          );
        }
      }
      return NextResponse.json({ success: true });
    }

    // Action 5: Delete user
    if (action === "delete") {
      const { userId } = body;
      await query("DELETE FROM user_permissions WHERE user_id = ?", [userId]);
      await query("DELETE FROM users WHERE id = ?", [userId]);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "Invalid action." }, { status: 400 });
  } catch (error: any) {
    console.error("POST /api/users error:", error);
    return NextResponse.json({ success: false, error: error?.message || "Server error" }, { status: 500 });
  }
}
