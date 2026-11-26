import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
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

    const users: User[] = rawUsers.map((u: any) => ({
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
