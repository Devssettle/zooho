import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { INITIAL_CLIENTS } from "@/lib/initialData";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rawClients = await query(`
      SELECT c.*, p.name as processor_name 
      FROM clients c 
      LEFT JOIN payment_processors p ON c.payment_processor_id = p.id 
      ORDER BY c.name ASC
    `);

    const clients = (rawClients || []).map((r: any) => ({
      id: r.id,
      clientCode: r.client_code || r.id,
      name: r.name,
      phone: r.phone || "",
      email: r.email || "",
      feesBear: r.fees_bear || "Yes",
      commissionPercent: r.commission_percent || "20.0%",
      commissionStructure: r.commission_structure || "ONE_PARTY",
      thirdPartyCommissionPercent: r.third_party_commission_percent || "0%",
      thirdPartyName: r.third_party_name || "",
      reservePercent: r.reserve_percent || "5.0%",
      securityDeposit: Number(r.security_deposit) || 0,
      previousBalance: Number(r.previous_balance) || 0,
      refundTermPercent: r.refund_term_percent || "50%",
      refundMethod: r.refund_method || "METHOD_1",
      processorChargebackFee: Number(r.processor_chargeback_fee) || 25,
      paymentProcessorId: r.payment_processor_id || "",
      paymentProcessorName: r.processor_name || "",
      loginEmail: r.login_email || "",
      loginPassword: r.login_password || "",
      status: r.status || "ACTIVE",
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString().split("T")[0]
          : String(r.created_at || "").split("T")[0],
    }));

    return NextResponse.json({ success: true, data: clients });
  } catch (err: any) {
    console.warn("GET /api/clients error, falling back to initial data:", err?.message);
    return NextResponse.json({ success: true, data: INITIAL_CLIENTS, fallback: true });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body.id || `cli-${Date.now().toString(36)}`;
    const clientCode = body.clientCode || id.toUpperCase();
    const name = body.name || "Unnamed Client";
    const phone = body.phone || "";
    const email = body.email || "";
    const feesBear = body.feesBear === "No" ? "No" : "Yes";
    const commissionPercent = body.commissionPercent || "20.0%";
    const commissionStructure = body.commissionStructure || "ONE_PARTY";
    const thirdPartyCommissionPercent = body.thirdPartyCommissionPercent || "0%";
    const thirdPartyName = body.thirdPartyName || null;
    const reservePercent = body.reservePercent || "5.0%";
    const securityDeposit = Number(body.securityDeposit) || 0;
    const previousBalance = Number(body.previousBalance) || 0;
    const refundTermPercent = body.refundTermPercent || "50%";
    const refundMethod = body.refundMethod || "METHOD_1";
    const processorChargebackFee = Number(body.processorChargebackFee) || 25;
    const paymentProcessorId = body.paymentProcessorId || null;
    const loginEmail = body.loginEmail || null;
    const loginPassword = body.loginPassword || null;
    const status = body.status || "ACTIVE";

    // Enforce Uniqueness: check clientCode and email against MySQL database
    const trimmedCode = (clientCode || "").trim().toUpperCase();
    const trimmedEmail = (email || "").trim().toLowerCase();
    const trimmedLogin = (loginEmail || email || "").trim().toLowerCase();

    let dbChecked = false;
    try {
      const dbConflicts = await query<any[]>(
        `SELECT id, name, client_code, email, login_email 
         FROM clients 
         WHERE id != ? AND (
           (UPPER(client_code) = UPPER(?) AND client_code != '') OR
           (LOWER(email) = LOWER(?) AND email != '') OR
           (LOWER(login_email) = LOWER(?) AND login_email != '') OR
           (LOWER(email) = LOWER(?) AND email != '') OR
           (LOWER(login_email) = LOWER(?) AND login_email != '')
         ) LIMIT 1`,
        [id, trimmedCode, trimmedEmail, trimmedLogin, trimmedEmail, trimmedLogin]
      );
      dbChecked = true;
      if (dbConflicts && dbConflicts.length > 0) {
        const c = dbConflicts[0];
        const isCode = (c.client_code || "").trim().toUpperCase() === trimmedCode;
        const errorMsg = isCode
          ? `Client Code "${trimmedCode}" is already assigned to "${c.name}". Each client must have a unique client code.`
          : `Email "${trimmedLogin || trimmedEmail}" is already registered to "${c.name}" (${c.client_code}). Each client must have a unique email address.`;
        return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
      }
    } catch (dbErr: any) {
      console.warn("MySQL uniqueness check query failed, checking fallback:", dbErr?.message);
    }

    // Fallback: only check INITIAL_CLIENTS if MySQL was offline
    if (!dbChecked) {
      const initialConflict = INITIAL_CLIENTS.find((c) => {
        if (c.id === id) return false;
        const cCode = (c.clientCode || "").trim().toUpperCase();
        const cEmail = (c.email || "").trim().toLowerCase();
        const cLogin = (c.loginEmail || "").trim().toLowerCase();

        const codeMatch = trimmedCode && cCode === trimmedCode;
        const emailMatch =
          (trimmedEmail && (cEmail === trimmedEmail || cLogin === trimmedEmail)) ||
          (trimmedLogin && (cEmail === trimmedLogin || cLogin === trimmedLogin));

        return codeMatch || emailMatch;
      });

      if (initialConflict) {
        const isCode = (initialConflict.clientCode || "").trim().toUpperCase() === trimmedCode;
        const errorMsg = isCode
          ? `Client Code "${trimmedCode}" is already assigned to "${initialConflict.name}". Each client must have a unique client code.`
          : `Email "${trimmedLogin || trimmedEmail}" is already registered to "${initialConflict.name}" (${initialConflict.clientCode}). Each client must have a unique email address.`;
        return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
      }
    }

    await query(
      `INSERT INTO clients (
        id, client_code, name, phone, email, fees_bear, 
        commission_percent, commission_structure, third_party_commission_percent, third_party_name,
        reserve_percent, security_deposit, previous_balance, 
        refund_term_percent, refund_method, processor_chargeback_fee, 
        payment_processor_id, login_email, login_password, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), NOW())
      ON DUPLICATE KEY UPDATE 
        client_code = VALUES(client_code),
        name = VALUES(name),
        phone = VALUES(phone),
        email = VALUES(email),
        fees_bear = VALUES(fees_bear),
        commission_percent = VALUES(commission_percent),
        commission_structure = VALUES(commission_structure),
        third_party_commission_percent = VALUES(third_party_commission_percent),
        third_party_name = VALUES(third_party_name),
        reserve_percent = VALUES(reserve_percent),
        security_deposit = VALUES(security_deposit),
        previous_balance = VALUES(previous_balance),
        refund_term_percent = VALUES(refund_term_percent),
        refund_method = VALUES(refund_method),
        processor_chargeback_fee = VALUES(processor_chargeback_fee),
        payment_processor_id = VALUES(payment_processor_id),
        login_email = VALUES(login_email),
        login_password = VALUES(login_password),
        status = VALUES(status),
        updated_at = NOW()`,
      [
        id,
        clientCode,
        name,
        phone,
        email,
        feesBear,
        commissionPercent,
        commissionStructure,
        thirdPartyCommissionPercent,
        thirdPartyName,
        reservePercent,
        securityDeposit,
        previousBalance,
        refundTermPercent,
        refundMethod,
        processorChargebackFee,
        paymentProcessorId,
        loginEmail,
        loginPassword,
        status,
      ]
    );

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error("POST /api/clients error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    // Enforce Uniqueness: check clientCode and email against MySQL database
    const trimmedCode = (body.clientCode || body.id).trim().toUpperCase();
    const trimmedEmail = (body.email || "").trim().toLowerCase();
    const trimmedLogin = (body.loginEmail || body.email || "").trim().toLowerCase();

    let dbChecked = false;
    try {
      const dbConflicts = await query<any[]>(
        `SELECT id, name, client_code, email, login_email 
         FROM clients 
         WHERE id != ? AND (
           (UPPER(client_code) = UPPER(?) AND client_code != '') OR
           (LOWER(email) = LOWER(?) AND email != '') OR
           (LOWER(login_email) = LOWER(?) AND login_email != '') OR
           (LOWER(email) = LOWER(?) AND email != '') OR
           (LOWER(login_email) = LOWER(?) AND login_email != '')
         ) LIMIT 1`,
        [body.id, trimmedCode, trimmedEmail, trimmedLogin, trimmedEmail, trimmedLogin]
      );
      dbChecked = true;
      if (dbConflicts && dbConflicts.length > 0) {
        const c = dbConflicts[0];
        const isCode = (c.client_code || "").trim().toUpperCase() === trimmedCode;
        const errorMsg = isCode
          ? `Client Code "${trimmedCode}" is already assigned to "${c.name}". Each client must have a unique client code.`
          : `Email "${trimmedLogin || trimmedEmail}" is already registered to "${c.name}" (${c.client_code}). Each client must have a unique email address.`;
        return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
      }
    } catch (dbErr: any) {
      console.warn("MySQL uniqueness check query failed in PUT, checking fallback:", dbErr?.message);
    }

    // Fallback: only check INITIAL_CLIENTS if MySQL was offline
    if (!dbChecked) {
      const initialConflict = INITIAL_CLIENTS.find((c) => {
        if (c.id === body.id) return false;
        const cCode = (c.clientCode || "").trim().toUpperCase();
        const cEmail = (c.email || "").trim().toLowerCase();
        const cLogin = (c.loginEmail || "").trim().toLowerCase();

        const codeMatch = trimmedCode && cCode === trimmedCode;
        const emailMatch =
          (trimmedEmail && (cEmail === trimmedEmail || cLogin === trimmedEmail)) ||
          (trimmedLogin && (cEmail === trimmedLogin || cLogin === trimmedLogin));

        return codeMatch || emailMatch;
      });

      if (initialConflict) {
        const isCode = (initialConflict.clientCode || "").trim().toUpperCase() === trimmedCode;
        const errorMsg = isCode
          ? `Client Code "${trimmedCode}" is already assigned to "${initialConflict.name}". Each client must have a unique client code.`
          : `Email "${trimmedLogin || trimmedEmail}" is already registered to "${initialConflict.name}" (${initialConflict.clientCode}). Each client must have a unique email address.`;
        return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
      }
    }

    await query(
      `UPDATE clients SET 
        client_code = ?,
        name = ?,
        phone = ?,
        email = ?,
        fees_bear = ?,
        commission_percent = ?,
        commission_structure = ?,
        third_party_commission_percent = ?,
        third_party_name = ?,
        reserve_percent = ?,
        security_deposit = ?,
        previous_balance = ?,
        refund_term_percent = ?,
        refund_method = ?,
        processor_chargeback_fee = ?,
        payment_processor_id = ?,
        login_email = ?,
        login_password = ?,
        status = ?,
        updated_at = NOW()
      WHERE id = ?`,
      [
        body.clientCode || body.id,
        body.name,
        body.phone || "",
        body.email || "",
        body.feesBear === "No" ? "No" : "Yes",
        body.commissionPercent || "20.0%",
        body.commissionStructure || "ONE_PARTY",
        body.thirdPartyCommissionPercent || "0%",
        body.thirdPartyName || null,
        body.reservePercent || "5.0%",
        Number(body.securityDeposit) || 0,
        Number(body.previousBalance) || 0,
        body.refundTermPercent || "50%",
        body.refundMethod || "METHOD_1",
        Number(body.processorChargebackFee) || 25,
        body.paymentProcessorId || null,
        body.loginEmail || null,
        body.loginPassword || null,
        body.status || "ACTIVE",
        body.id,
      ]
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("PUT /api/clients error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing id parameter" }, { status: 400 });
    }

    await query(`DELETE FROM clients WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, deleted: id });
  } catch (err: any) {
    console.error("DELETE /api/clients error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
