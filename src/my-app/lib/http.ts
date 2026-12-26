import { AppError, fromSql } from "./errors";
import { RE_DATE, RE_TIME } from "./util";

export function ok<T>(data: T, status = 200) {
  return Response.json(data, { status });
}

export function fail(e: unknown) {
  const err = e instanceof AppError ? e : fromSql(e);
  const status =
    err.kind === "overbooking" ? 409 :
    err.kind === "notfound" ? 404 :
    err.kind === "auth" ? 401 :
    err.kind === "forbidden" ? 403 :
    err.kind === "server" ? 500 : 400;
  return Response.json({ error: err.message, kind: err.kind, code: err.code }, { status });
}

export function int(v: unknown, name: string): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new AppError(`${name} không hợp lệ.`);
  return n;
}
export function optInt(v: string | null): number | undefined {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}
export function date(v: unknown, name: string): string {
  if (typeof v !== "string" || !RE_DATE.test(v)) throw new AppError(`${name} phải có dạng YYYY-MM-DD.`);
  return v;
}
export function time(v: unknown, name: string): string {
  if (typeof v !== "string" || !RE_TIME.test(v)) throw new AppError(`${name} phải có dạng HH:MM.`);
  return v;
}
