"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  kind: string;
  constructor(message: string, kind = "server") {
    super(message);
    this.kind = kind;
  }
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: json !== undefined ? JSON.stringify(json) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !url.includes("/api/auth/dang-nhap") && !location.pathname.startsWith("/dang-nhap")) {
    location.href = "/dang-nhap"; // het phien -> ve trang dang nhap
  }
  if (!res.ok) throw new ApiError(data.error ?? "Có lỗi xảy ra.", data.kind);
  return data as T;
}

/** Tai du lieu khi url thay doi; url = null thi khong goi. */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }
    const my = ++seq.current;
    setLoading(true);
    api<T>(url)
      .then((d) => { if (my === seq.current) { setData(d); setError(null); } })
      .catch((e: Error) => { if (my === seq.current) { setError(e.message); setData(null); } })
      .finally(() => { if (my === seq.current) setLoading(false); });
  }, [url, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}

export function useDebounced<T>(v: T, ms = 250): T {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}
