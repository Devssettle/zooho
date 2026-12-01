import { NextResponse } from "next/server";
import { getDbPool } from "@/lib/mysql";
import type { PoolConnection } from "mysql2/promise";

export type DeletableEntityType =
  | "client"
  | "company"
  | "payment_processor"
  | "bank"
  | "payment_method"
  | "payout_method"
  | "sales_log";

export interface DependencySummary {
  paymentProcessors?: number;
  clients?: number;
  salesLogs?: number;
  payoutRecords?: number;
}

export interface CascadeDeleteResult {
  success: boolean;
  requiresCascade?: boolean;
  status: number;
  error?: string;
  deleted?: string;
  dependencies?: DependencySummary;
  dependencyDetails?: string[];
}

function placeholders(arr: string[]): string {
  return arr.map(() => "?").join(", ");
}

async function selectIds(conn: PoolConnection, sql: string, params: any[]): Promise<string[]> {
  const [rows] = await conn.execute<any[]>(sql, params);
  return (rows || []).map((r: any) => String(r.id));
}

async function countRows(conn: PoolConnection, sql: string, params: any[]): Promise<number> {
  const [rows] = await conn.execute<any[]>(sql, params);
  return Number(rows?.[0]?.cnt || 0);
}

/**
 * Inspects dependent records for the given entity and either returns a 409
 * dependency error (when `cascade` is false and linked rows exist) or executes
 * an atomic bottom-up cascade delete inside a MySQL transaction.
 */
export async function executeCascadeDelete(
  entityType: DeletableEntityType,
  id: string,
  cascade: boolean
): Promise<CascadeDeleteResult> {
  const pool = getDbPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    let processorIds: string[] = [];
    let clientIds: string[] = [];
    let salesLogIds: string[] = [];
    let payoutCount = 0;

    if (entityType === "client") {
      clientIds = [id];
      salesLogIds = await selectIds(conn, "SELECT id FROM sales_logs WHERE client_id = ?", [id]);
      if (salesLogIds.length > 0) {
        payoutCount = await countRows(
          conn,
          `SELECT COUNT(*) AS cnt FROM payout_records WHERE client_id = ? OR sales_log_id IN (${placeholders(salesLogIds)})`,
          [id, ...salesLogIds]
        );
      } else {
        payoutCount = await countRows(
          conn,
          "SELECT COUNT(*) AS cnt FROM payout_records WHERE client_id = ?",
          [id]
        );
      }
    } else if (entityType === "payment_processor") {
      processorIds = [id];
      clientIds = await selectIds(conn, "SELECT id FROM clients WHERE payment_processor_id = ?", [id]);
      if (clientIds.length > 0) {
        salesLogIds = await selectIds(
          conn,
          `SELECT id FROM sales_logs WHERE payment_processor_id = ? OR client_id IN (${placeholders(clientIds)})`,
          [id, ...clientIds]
        );
      } else {
        salesLogIds = await selectIds(
          conn,
          "SELECT id FROM sales_logs WHERE payment_processor_id = ?",
          [id]
        );
      }
    } else if (entityType === "company") {
      processorIds = await selectIds(
        conn,
        "SELECT id FROM payment_processors WHERE linked_company_id = ?",
        [id]
      );
      if (processorIds.length > 0) {
        clientIds = await selectIds(
          conn,
          `SELECT id FROM clients WHERE payment_processor_id IN (${placeholders(processorIds)})`,
          processorIds
        );
        if (clientIds.length > 0) {
          salesLogIds = await selectIds(
            conn,
            `SELECT id FROM sales_logs WHERE payment_processor_id IN (${placeholders(processorIds)}) OR client_id IN (${placeholders(clientIds)})`,
            [...processorIds, ...clientIds]
          );
        } else {
          salesLogIds = await selectIds(
            conn,
            `SELECT id FROM sales_logs WHERE payment_processor_id IN (${placeholders(processorIds)})`,
            processorIds
          );
        }
      }
    } else if (entityType === "bank") {
      salesLogIds = await selectIds(conn, "SELECT id FROM sales_logs WHERE bank_id = ?", [id]);
    } else if (entityType === "payment_method") {
      salesLogIds = await selectIds(conn, "SELECT id FROM sales_logs WHERE payment_method_id = ?", [id]);
    } else if (entityType === "payout_method") {
      salesLogIds = await selectIds(conn, "SELECT id FROM sales_logs WHERE payout_method_id = ?", [id]);
    } else if (entityType === "sales_log") {
      payoutCount = await countRows(
        conn,
        "SELECT COUNT(*) AS cnt FROM payout_records WHERE sales_log_id = ?",
        [id]
      );
    }

    // Count payout_records for processor/company/bank/method chains if not already counted
    if (entityType !== "client" && entityType !== "sales_log") {
      const clauses: string[] = [];
      const params: any[] = [];
      if (clientIds.length > 0) {
        clauses.push(`client_id IN (${placeholders(clientIds)})`);
        params.push(...clientIds);
      }
      if (salesLogIds.length > 0) {
        clauses.push(`sales_log_id IN (${placeholders(salesLogIds)})`);
        params.push(...salesLogIds);
      }
      if (clauses.length > 0) {
        payoutCount = await countRows(
          conn,
          `SELECT COUNT(*) AS cnt FROM payout_records WHERE ${clauses.join(" OR ")}`,
          params
        );
      }
    }

    // Build human-readable dependency counts excluding the root target itself
    const depProcessors = entityType === "company" ? processorIds.length : 0;
    const depClients =
      entityType === "company" || entityType === "payment_processor" ? clientIds.length : 0;
    const depSalesLogs = entityType !== "sales_log" ? salesLogIds.length : 0;
    const depPayouts = payoutCount;

    const details: string[] = [];
    if (depProcessors > 0) details.push(`${depProcessors} linked Payment Processor(s)`);
    if (depClients > 0) details.push(`${depClients} linked Client(s)`);
    if (depSalesLogs > 0) details.push(`${depSalesLogs} Sales Log Transaction(s)`);
    if (depPayouts > 0) details.push(`${depPayouts} Payout Settlement Record(s)`);

    const hasDependencies = details.length > 0;

    if (hasDependencies && !cascade) {
      await conn.rollback();
      const labelMap: Record<DeletableEntityType, string> = {
        client: "Client",
        company: "Company",
        payment_processor: "Payment Processor",
        bank: "Bank Account",
        payment_method: "Payment Method",
        payout_method: "Payout Method",
        sales_log: "Sales Transaction",
      };
      return {
        success: false,
        requiresCascade: true,
        status: 409,
        error: `Cannot delete ${labelMap[entityType]} directly because related chain data exists: ${details.join(", ")}.`,
        dependencies: {
          paymentProcessors: depProcessors,
          clients: depClients,
          salesLogs: depSalesLogs,
          payoutRecords: depPayouts,
        },
        dependencyDetails: details,
      };
    }

    // Execute atomic bottom-up deletion
    if (entityType === "sales_log") {
      await conn.execute("DELETE FROM payout_records WHERE sales_log_id = ?", [id]);
      await conn.execute("DELETE FROM sales_logs WHERE id = ?", [id]);
    } else {
      // 1. Delete dependent payout_records
      const pClauses: string[] = [];
      const pParams: any[] = [];
      if (clientIds.length > 0) {
        pClauses.push(`client_id IN (${placeholders(clientIds)})`);
        pParams.push(...clientIds);
      }
      if (salesLogIds.length > 0) {
        pClauses.push(`sales_log_id IN (${placeholders(salesLogIds)})`);
        pParams.push(...salesLogIds);
      }
      if (pClauses.length > 0) {
        await conn.execute(`DELETE FROM payout_records WHERE ${pClauses.join(" OR ")}`, pParams);
      }

      // 2. Delete dependent sales_logs
      if (salesLogIds.length > 0) {
        await conn.execute(
          `DELETE FROM sales_logs WHERE id IN (${placeholders(salesLogIds)})`,
          salesLogIds
        );
      }

      // 3. Delete dependent or target clients
      if (entityType === "client") {
        await conn.execute("DELETE FROM clients WHERE id = ?", [id]);
      } else if (clientIds.length > 0) {
        await conn.execute(
          `DELETE FROM clients WHERE id IN (${placeholders(clientIds)})`,
          clientIds
        );
      }

      // 4. Delete dependent or target payment_processors
      if (entityType === "payment_processor") {
        await conn.execute("DELETE FROM payment_processors WHERE id = ?", [id]);
      } else if (entityType === "company" && processorIds.length > 0) {
        await conn.execute(
          `DELETE FROM payment_processors WHERE id IN (${placeholders(processorIds)})`,
          processorIds
        );
      }

      // 5. Delete remaining root entity
      if (entityType === "company") {
        await conn.execute("DELETE FROM companies WHERE id = ?", [id]);
      } else if (entityType === "bank") {
        await conn.execute("DELETE FROM banks WHERE id = ?", [id]);
      } else if (entityType === "payment_method") {
        await conn.execute("DELETE FROM payment_methods WHERE id = ?", [id]);
      } else if (entityType === "payout_method") {
        await conn.execute("DELETE FROM payout_methods WHERE id = ?", [id]);
      }
    }

    await conn.commit();
    return {
      success: true,
      status: 200,
      deleted: id,
      dependencies: {
        paymentProcessors: depProcessors,
        clients: depClients,
        salesLogs: depSalesLogs,
        payoutRecords: depPayouts,
      },
    };
  } catch (err: any) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback errors
    }
    return {
      success: false,
      status: 500,
      error: err?.message || "Failed to delete record.",
    };
  } finally {
    conn.release();
  }
}

/**
 * Shared HTTP DELETE handler that checks `?id=` and optional `?cascade=true`.
 */
export async function handleCascadeDeleteRequest(
  req: Request,
  entityType: DeletableEntityType
) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { success: false, error: "Missing id parameter" },
      { status: 400 }
    );
  }

  const cascade = searchParams.get("cascade") === "true";
  const result = await executeCascadeDelete(entityType, id, cascade);
  const { status, ...payload } = result;
  return NextResponse.json(payload, { status });
}
