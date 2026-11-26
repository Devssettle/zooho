import mysql from "mysql2/promise";

// Global connection pool to prevent exhausting connections in Next.js serverless/dev reload
let pool: mysql.Pool | null = null;

export function getDbPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || "82.197.83.109",
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || "u157846609_portal",
      password: process.env.DB_PASSWORD || "Qf^9L^@6sOu",
      database: process.env.DB_NAME || "u157846609_portal",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      connectTimeout: 4000,
    });
  }
  return pool;
}

export async function query<T = any>(sql: string, params: any[] = []): Promise<T> {
  const db = getDbPool();
  const [results] = await db.execute(sql, params);
  return results as T;
}
