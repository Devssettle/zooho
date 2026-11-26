import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const clientId = searchParams.get("clientId");

    let sql = `SELECT * FROM payout_records`;
    const params: any[] = [];
    if (clientId) {
      sql += ` WHERE client_id = ?`;
      params.push(clientId);
    }
    sql += ` ORDER BY created_at DESC`;

    const raw = await query(sql, params);
    return NextResponse.json({ success: true, data: raw || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Support single record or batch of records
    const records = Array.isArray(body)
      ? body
      : Array.isArray(body.batch)
      ? body.batch
      : [body];

    if (!records.length) {
      return NextResponse.json({ success: false, error: "No payout records provided" }, { status: 400 });
    }

    for (const record of records) {
      const {
        salesLogId,
        clientId,
        grossAmount,
        merchantFee,
        clientPayout,
        reserveHeld,
        ourCommission,
        isPaid,
        notes,
        payoutMethod,
      } = record;

      if (!salesLogId) continue;

      await query(
        `INSERT INTO payout_records (
          sales_log_id, client_id, gross_amount, merchant_fee, client_payout, 
          reserve_held, our_commission, is_paid, paid_at, created_at, notes, payout_method
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, IF(? = 1, NOW(), NULL), NOW(), ?, ?)
        ON DUPLICATE KEY UPDATE 
          is_paid = VALUES(is_paid),
          paid_at = IF(VALUES(is_paid) = 1, NOW(), NULL),
          client_payout = VALUES(client_payout),
          gross_amount = VALUES(gross_amount),
          notes = COALESCE(VALUES(notes), notes),
          payout_method = COALESCE(VALUES(payout_method), payout_method)`,
        [
          salesLogId,
          clientId || null,
          Number(grossAmount) || 0,
          Number(merchantFee) || 0,
          Number(clientPayout) || 0,
          Number(reserveHeld) || 0,
          Number(ourCommission) || 0,
          isPaid ? 1 : 0,
          isPaid ? 1 : 0,
          notes || null,
          payoutMethod || null,
        ]
      );
    }

    return NextResponse.json({ success: true, count: records.length });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const salesLogId = searchParams.get("salesLogId");

    if (!salesLogId) {
      return NextResponse.json({ success: false, error: "Missing salesLogId parameter" }, { status: 400 });
    }

    await query(`DELETE FROM payout_records WHERE sales_log_id = ?`, [salesLogId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
