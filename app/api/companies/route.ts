import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await query(`SELECT * FROM companies ORDER BY name ASC`);
    const data = (raw || []).map((r: any) => ({
      id: r.id,
      code: r.code || r.id,
      name: r.name,
      contactEmail: r.contact_email || "",
      contactPhone: r.contact_phone || "",
      status: r.status || "ACTIVE",
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString().split("T")[0]
          : String(r.created_at || "").split("T")[0],
    }));
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body.id || `comp-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO companies (id, code, name, contact_email, contact_phone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURDATE(), NOW())
       ON DUPLICATE KEY UPDATE 
         code = VALUES(code),
         name = VALUES(name),
         contact_email = VALUES(contact_email),
         contact_phone = VALUES(contact_phone),
         status = VALUES(status),
         updated_at = NOW()`,
      [id, body.code || id.toUpperCase(), body.name, body.contactEmail || "", body.contactPhone || "", body.status || "ACTIVE"]
    );
    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    await query(`DELETE FROM companies WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, deleted: id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
