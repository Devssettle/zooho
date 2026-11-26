import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import {
  INITIAL_SALES_LOGS,
  INITIAL_CLIENTS,
  INITIAL_COMPANIES,
  INITIAL_BANKS,
  INITIAL_PROCESSORS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PAYOUT_METHODS,
  INITIAL_EXPENSE_ACCOUNTS,
} from "@/lib/initialData";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [
      rawSales,
      rawClients,
      rawCompanies,
      rawBanks,
      rawProcessors,
      rawPayMethods,
      rawPayoutMethods,
      rawExpenses,
      rawPaidRecords,
    ] = await Promise.all([
      query(`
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
      `),
      query(`
        SELECT c.*, p.name as processor_name 
        FROM clients c 
        LEFT JOIN payment_processors p ON c.payment_processor_id = p.id 
        ORDER BY c.name ASC
      `),
      query(`SELECT * FROM companies ORDER BY name ASC`),
      query(`SELECT * FROM banks ORDER BY bank_name ASC`),
      query(`
        SELECT p.*, c.name as company_name 
        FROM payment_processors p 
        LEFT JOIN companies c ON p.linked_company_id = c.id 
        ORDER BY p.name ASC
      `),
      query(`SELECT * FROM payment_methods ORDER BY name ASC`),
      query(`SELECT * FROM payout_methods ORDER BY name ASC`),
      query(`SELECT * FROM expense_accounts ORDER BY account_code ASC`),
      query(`SELECT * FROM payout_records ORDER BY created_at DESC`),
    ]);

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

    const companies = (rawCompanies || []).map((r: any) => ({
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

    const banks = (rawBanks || []).map((r: any) => ({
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

    const paymentProcessors = (rawProcessors || []).map((r: any) => ({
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

    const paymentMethods = (rawPayMethods || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description || "",
      status: r.status || "ACTIVE",
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString().split("T")[0]
          : String(r.created_at || "").split("T")[0],
    }));

    const payoutMethods = (rawPayoutMethods || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description || "",
      status: r.status || "ACTIVE",
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString().split("T")[0]
          : String(r.created_at || "").split("T")[0],
    }));

    const expenseAccounts = (rawExpenses || []).map((r: any) => ({
      id: r.id,
      accountCode: r.account_code || r.id,
      name: r.name,
      description: r.description || "",
      status: r.status || "ACTIVE",
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString().split("T")[0]
          : String(r.created_at || "").split("T")[0],
    }));

    const payoutRecords = (rawPaidRecords || []).map((r: any) => ({
      id: r.id,
      salesLogId: r.sales_log_id,
      clientId: r.client_id,
      grossAmount: Number(r.gross_amount) || 0,
      merchantFee: Number(r.merchant_fee) || 0,
      clientPayout: Number(r.client_payout) || 0,
      reserveHeld: Number(r.reserve_held) || 0,
      ourCommission: Number(r.our_commission) || 0,
      isPaid: Boolean(r.is_paid),
      paidAt: r.paid_at
        ? r.paid_at instanceof Date
          ? r.paid_at.toISOString().replace("T", " ").slice(0, 19)
          : String(r.paid_at).replace("T", " ").slice(0, 19)
        : null,
      createdAt: r.created_at
        ? r.created_at instanceof Date
          ? r.created_at.toISOString().replace("T", " ").slice(0, 19)
          : String(r.created_at).replace("T", " ").slice(0, 19)
        : null,
      notes: r.notes || "",
      payoutMethod: r.payout_method || "",
    }));

    const paidPayoutIds = payoutRecords
      .filter((r) => r.isPaid)
      .map((r) => r.salesLogId);

    return NextResponse.json({
      success: true,
      data: {
        salesLogs,
        clients,
        companies,
        banks,
        paymentProcessors,
        paymentMethods,
        payoutMethods,
        expenseAccounts,
        paidPayoutIds,
        payoutRecords,
      },
    });
  } catch (error: any) {
    console.warn("API /api/data MySQL error, serving master seed fallback:", error?.message);
    return NextResponse.json({
      success: true,
      data: {
        salesLogs: INITIAL_SALES_LOGS,
        clients: INITIAL_CLIENTS,
        companies: INITIAL_COMPANIES,
        banks: INITIAL_BANKS,
        paymentProcessors: INITIAL_PROCESSORS,
        paymentMethods: INITIAL_PAYMENT_METHODS,
        payoutMethods: INITIAL_PAYOUT_METHODS,
        expenseAccounts: INITIAL_EXPENSE_ACCOUNTS,
        paidPayoutIds: [],
        payoutRecords: [],
      },
    });
  }
}
