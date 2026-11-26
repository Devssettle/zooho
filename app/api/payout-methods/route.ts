import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await query(`SELECT * FROM payout_methods ORDER BY name ASC`);
    const data = (raw || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description || "",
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
    const id = body.id || `pom-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO payout_methods (id, name, description, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, CURDATE(), NOW())
       ON DUPLICATE KEY UPDATE 
         name = VALUES(name),
         description = VALUES(description),
         status = VALUES(status),
         updated_at = NOW()`,
      [id, body.name, body.description || "", body.status || "ACTIVE"]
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
    await query(`DELETE FROM payout_methods WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, deleted: id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
