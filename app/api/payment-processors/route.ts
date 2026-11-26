import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { INITIAL_PROCESSORS } from "@/lib/initialData";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await query(`
      SELECT p.*, c.name as company_name 
      FROM payment_processors p 
      LEFT JOIN companies c ON p.linked_company_id = c.id 
      ORDER BY p.name ASC
    `);
    const data = (raw || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      linkedCompanyId: r.linked_company_id || "",
      linkedCompanyName: r.company_name || "",
      type: r.type || "Credit Card",
      status: r.status || "ACTIVE",
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString().split("T")[0]
          : String(r.created_at || "").split("T")[0],
    }));
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.warn("GET /api/payment-processors error, falling back to initial data:", err?.message);
    return NextResponse.json({ success: true, data: INITIAL_PROCESSORS, fallback: true });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body.id || `proc-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO payment_processors (id, name, linked_company_id, type, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, CURDATE(), NOW())
       ON DUPLICATE KEY UPDATE 
         name = VALUES(name),
         linked_company_id = VALUES(linked_company_id),
         type = VALUES(type),
         status = VALUES(status),
         updated_at = NOW()`,
      [id, body.name, body.linkedCompanyId || null, body.type || "Credit Card", body.status || "ACTIVE"]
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
    await query(`DELETE FROM payment_processors WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, deleted: id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
