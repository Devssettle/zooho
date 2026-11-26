import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = await query(`SELECT * FROM banks ORDER BY bank_name ASC`);
    const data = (raw || []).map((r: any) => ({
      id: r.id,
      bankName: r.bank_name,
      accountTitle: r.account_title || "",
      accountNumberIban: r.account_number_iban || "",
      currency: r.currency || "USD",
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
    const id = body.id || `bank-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO banks (id, bank_name, account_title, account_number_iban, currency, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURDATE(), NOW())
       ON DUPLICATE KEY UPDATE 
         bank_name = VALUES(bank_name),
         account_title = VALUES(account_title),
         account_number_iban = VALUES(account_number_iban),
         currency = VALUES(currency),
         status = VALUES(status),
         updated_at = NOW()`,
      [id, body.bankName, body.accountTitle || "", body.accountNumberIban || "", body.currency || "USD", body.status || "ACTIVE"]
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
    await query(`DELETE FROM banks WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, deleted: id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
