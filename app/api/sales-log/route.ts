import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { handleCascadeDeleteRequest } from "@/lib/cascadeDelete";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rawSales = await query(`
      SELECT s.*, 
             c.name as client_name, 
             p.name as payment_processor_name, 
             m.name as payment_method_name, 
             pm.name as payout_method_name, 
             b.bank_name 
      FROM sales_logs s 
      LEFT JOIN clients c ON s.client_id = c.id 
      LEFT JOIN payment_processors p ON s.payment_processor_id = p.id 
      LEFT JOIN payment_methods m ON s.payment_method_id = m.id 
      LEFT JOIN payout_methods pm ON s.payout_method_id = pm.id 
      LEFT JOIN banks b ON s.bank_id = b.id 
      ORDER BY s.transaction_date DESC, s.created_at DESC
    `);

    const salesLogs = (rawSales || []).map((r: any) => ({
      id: r.id,
      voucherNumber: r.voucher_number || r.id,
      transactionDate:
        r.transaction_date instanceof Date
          ? r.transaction_date.toISOString().split("T")[0]
          : String(r.transaction_date || "").split("T")[0],
      direction: r.direction || "Received",
      paymentProcessorId: r.payment_processor_id || "",
      paymentProcessorName: r.payment_processor_name || "",
      clientId: r.client_id || "",
      clientName: r.client_name || "",
      customerName: r.customer_name || "",
      amount: Number(r.amount) || 0,
      additionalFee: Number(r.additional_fee) || 0,
      reservePercent: r.reserve_percent || "0%",
      reserveAmount: Number(r.reserve_amount) || 0,
      externalReference: r.external_reference || "",
      paymentMethodId: r.payment_method_id || "",
      paymentMethodName: r.payment_method_name || "",
      payoutMethodId: r.payout_method_id || "",
      payoutMethodName: r.payout_method_name || "",
      accountTitle: r.account_title || "",
      bankId: r.bank_id || "",
      bankName: r.bank_name || "",
      status: r.status || "Captured",
      depositedStatus: r.deposited_status || "",
      releaseStatus: r.release_status || "Unreleased",
      notificationCharges: Number(r.notification_charges) || 0,
      notes: r.notes || "",
      createdBy: r.created_by || "Harry Kennedy",
      createdAt: r.created_at
        ? r.created_at instanceof Date
          ? r.created_at.toISOString().replace("T", " ").slice(0, 19)
          : String(r.created_at).replace("T", " ").slice(0, 19)
        : "",
    }));

    return NextResponse.json({ success: true, data: salesLogs });
  } catch (err: any) {
    console.error("GET /api/sales-log error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body.id || `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const voucherNumber = body.voucherNumber || id.replace("TXN", "VCH");
    const transactionDate = body.transactionDate || new Date().toISOString().split("T")[0];
    const direction = body.direction || "Received";
    const paymentProcessorId = body.paymentProcessorId || null;
    const clientId = body.clientId || null;
    const customerName = body.customerName || null;
    const amount = Number(body.amount) || 0;
    const additionalFee = Number(body.additionalFee) || 0;
    const reservePercent = body.reservePercent || "0%";
    const reserveAmount = Number(body.reserveAmount) || 0;
    const externalReference = body.externalReference || null;
    const paymentMethodId = body.paymentMethodId || null;
    let payoutMethodId = body.payoutMethodId || null;
    if (payoutMethodId === "pout-remitly") {
      const existingRemitly: any[] = await query(
        "SELECT id FROM payout_methods WHERE LOWER(name) = LOWER(?) LIMIT 1",
        ["Remitly"]
      );
      if (existingRemitly.length > 0) {
        payoutMethodId = existingRemitly[0].id;
      } else {
        await query(
          `INSERT INTO payout_methods (id, name, description, status, created_at, updated_at)
           VALUES (?, ?, ?, 'ACTIVE', CURDATE(), NOW())`,
          ["pout-remitly", "Remitly", "Remitly client disbursement"]
        );
        payoutMethodId = "pout-remitly";
      }
    }
    const bankId = body.bankId || null;
    const accountTitle = body.accountTitle || null;
    const status = body.status || "Captured";
    const depositedStatus = body.depositedStatus || null;
    const releaseStatus = body.releaseStatus || "Unreleased";
    const notificationCharges = Number(body.notificationCharges) || 0;
    const notes = body.notes || "";
    const createdBy = body.createdBy || "Harry Kennedy";

    await query(
      `INSERT INTO sales_logs (
        id, voucher_number, transaction_date, direction, 
        payment_processor_id, client_id, customer_name, amount, 
        additional_fee, reserve_percent, reserve_amount, external_reference, 
        payment_method_id, payout_method_id, bank_id, account_title, status, deposited_status, release_status, notification_charges, notes, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      ON DUPLICATE KEY UPDATE 
        voucher_number = VALUES(voucher_number),
        transaction_date = VALUES(transaction_date),
        direction = VALUES(direction),
        payment_processor_id = VALUES(payment_processor_id),
        client_id = VALUES(client_id),
        customer_name = VALUES(customer_name),
        amount = VALUES(amount),
        additional_fee = VALUES(additional_fee),
        reserve_percent = VALUES(reserve_percent),
        reserve_amount = VALUES(reserve_amount),
        external_reference = VALUES(external_reference),
        payment_method_id = VALUES(payment_method_id),
        payout_method_id = VALUES(payout_method_id),
        bank_id = VALUES(bank_id),
        account_title = VALUES(account_title),
        status = VALUES(status),
        deposited_status = VALUES(deposited_status),
        release_status = VALUES(release_status),
        notification_charges = VALUES(notification_charges),
        notes = VALUES(notes),
        updated_at = NOW()`,
      [
        id,
        voucherNumber,
        transactionDate,
        direction,
        paymentProcessorId,
        clientId,
        customerName,
        amount,
        additionalFee,
        reservePercent,
        reserveAmount,
        externalReference,
        paymentMethodId,
        payoutMethodId,
        bankId,
        accountTitle,
        status,
        depositedStatus,
        releaseStatus,
        notificationCharges,
        notes,
        createdBy,
      ]
    );

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error("POST /api/sales-log error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    await query(
      `UPDATE sales_logs SET 
        voucher_number = ?,
        transaction_date = ?,
        direction = ?,
        payment_processor_id = ?,
        client_id = ?,
        customer_name = ?,
        amount = ?,
        additional_fee = ?,
        reserve_percent = ?,
        reserve_amount = ?,
        external_reference = ?,
        payment_method_id = ?,
        payout_method_id = ?,
        bank_id = ?,
        account_title = ?,
        status = ?,
        deposited_status = ?,
        release_status = ?,
        notification_charges = ?,
        notes = ?,
        updated_at = NOW()
      WHERE id = ?`,
      [
        body.voucherNumber || body.id,
        body.transactionDate,
        body.direction || "Received",
        body.paymentProcessorId || null,
        body.clientId || null,
        body.customerName || null,
        Number(body.amount) || 0,
        Number(body.additionalFee) || 0,
        body.reservePercent || "0%",
        Number(body.reserveAmount) || 0,
        body.externalReference || null,
        body.paymentMethodId || null,
        body.payoutMethodId || null,
        body.bankId || null,
        body.accountTitle || null,
        body.status || "Captured",
        body.depositedStatus || null,
        body.releaseStatus || "Unreleased",
        Number(body.notificationCharges) || 0,
        body.notes || "",
        body.id,
      ]
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("PUT /api/sales-log error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }
    const updates: string[] = [];
    const params: any[] = [];
    if (body.releaseStatus !== undefined) {
      updates.push("release_status = ?");
      params.push(body.releaseStatus);
    }
    if (body.depositedStatus !== undefined) {
      updates.push("deposited_status = ?");
      params.push(body.depositedStatus);
    }
    if (body.status !== undefined) {
      updates.push("status = ?");
      params.push(body.status);
    }
    if (updates.length > 0) {
      params.push(body.id);
      await query(`UPDATE sales_logs SET ${updates.join(", ")}, updated_at = NOW() WHERE id = ?`, params);
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("PATCH /api/sales-log error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  return handleCascadeDeleteRequest(req, "sales_log");
}
