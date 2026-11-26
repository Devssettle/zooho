import { NextResponse } from "next/server";
import mysql from "mysql2/promise";
import dns from "dns/promises";

export const dynamic = "force-dynamic";

export async function GET() {
  const host = process.env.DB_HOST || "82.197.83.109";
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || "u157846609_portal";
  const password = process.env.DB_PASSWORD || "Qf^9L^@6sOu";
  const database = process.env.DB_NAME || "u157846609_portal";

  const startTime = Date.now();
  let resolvedIp = null;
  let vercelOutboundIp = "Unknown";

  try {
    const ipRes = await fetch("https://api.ipify.org?format=json", { cache: "no-store" });
    const ipData = await ipRes.json();
    vercelOutboundIp = ipData.ip || "Unknown";
  } catch {
    // fallback if external IP fetch fails
  }

  try {
    const lookup = await dns.lookup(host);
    resolvedIp = lookup.address;
  } catch (dnsErr: any) {
    resolvedIp = "DNS Lookup Failed: " + dnsErr?.message;
  }

  try {
    const connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      database,
      connectTimeout: 4000,
    });

    const [pingResult]: any = await connection.query("SELECT 1 + 1 AS ping, VERSION() AS version, DATABASE() AS database_name");
    const [tables]: any = await connection.query("SHOW TABLES");
    await connection.end();

    const latencyMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      connected: true,
      latencyMs,
      host,
      resolvedIp,
      vercelOutboundIp,
      port,
      user,
      database,
      version: pingResult?.[0]?.version || "Unknown",
      tablesCount: Array.isArray(tables) ? tables.length : 0,
      tables: Array.isArray(tables) ? tables.map((t) => Object.values(t)[0]) : [],
      message: "Database connection established successfully!",
    });
  } catch (error: any) {
    const latencyMs = Date.now() - startTime;
    const isTimeout = error?.code === "ETIMEDOUT" || String(error?.message).includes("ETIMEDOUT");
    const isAuth = error?.code === "ER_ACCESS_DENIED_ERROR";

    let diagnosis = "Unknown error occurred while connecting to the database.";
    if (isTimeout) {
      diagnosis = "Connection Timed Out (ETIMEDOUT). Hostinger's firewall is blocking incoming connections on port 3306. Remote MySQL has not been enabled for external/Vercel connections.";
    } else if (isAuth) {
      diagnosis = "Access Denied. Database username or password in .env.local does not match MySQL user permissions.";
    }

    return NextResponse.json(
      {
        success: false,
        connected: false,
        latencyMs,
        host,
        resolvedIp,
        vercelOutboundIp,
        port,
        user,
        database,
        errorCode: error?.code || "UNKNOWN",
        errorMessage: error?.message || "Failed to connect",
        diagnosis,
        fixSteps: [
          "1. Log into your Hostinger control panel (hPanel).",
          "2. Navigate to: Databases -> Remote MySQL.",
          "3. Under 'Create Remote Connection', select database: " + database,
          "4. In the 'IP (IPv4 or IPv6)' field, enter '%' (percent sign without quotes) to allow connections from any host/Vercel.",
          "5. Click 'Create'.",
          "6. Re-test this URL (/api/db-check) to confirm connection turns green.",
        ],
      },
      { status: 200 }
    );
  }
}
