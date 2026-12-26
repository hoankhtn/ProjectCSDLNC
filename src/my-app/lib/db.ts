import sql from "mssql";

export { sql };

export const hasDb = Boolean(process.env.DB_CONNECTION_STRING || process.env.DB_SERVER);

const g = globalThis as unknown as { __fitlifePool?: Promise<sql.ConnectionPool> };

export function getPool(): Promise<sql.ConnectionPool> {
  if (!g.__fitlifePool) {
    const cfg: string | sql.config = process.env.DB_CONNECTION_STRING
      ? process.env.DB_CONNECTION_STRING
      : {
          server: process.env.DB_SERVER as string,
          port: Number(process.env.DB_PORT ?? 1433),
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME ?? "FitLifeHub",
          options: {
            encrypt: process.env.DB_ENCRYPT === "true",
            trustServerCertificate: process.env.DB_TRUST_CERT !== "false",
          },
          pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
          requestTimeout: 30000,
        };
    const p = new sql.ConnectionPool(cfg as sql.config).connect();
    p.catch(() => {
      g.__fitlifePool = undefined; // cho phep thu ket noi lai o request sau
    });
    g.__fitlifePool = p;
  }
  return g.__fitlifePool;
}

export type Param = string | number | null | { type: sql.ISqlType | (() => sql.ISqlType); value: unknown };

export async function query<T = Record<string, unknown>>(
  text: string,
  params: Record<string, Param> = {},
): Promise<sql.IResult<T>> {
  const pool = await getPool();
  const req = pool.request();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && typeof v === "object") req.input(k, v.type as sql.ISqlType, v.value);
    else if (typeof v === "number") req.input(k, Number.isInteger(v) ? sql.Int : sql.Float, v);
    else if (v === null) req.input(k, sql.NVarChar, null);
    else req.input(k, sql.NVarChar(400), v);
  }
  return req.query<T>(text);
}

export const money = (v: number): Param => ({ type: sql.Decimal(18, 2), value: v });
