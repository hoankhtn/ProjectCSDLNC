"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useApi, useDebounced } from "@/lib/client";
import { toMinutes } from "@/lib/util";

export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b-2 border-gold-bright pb-4">
      <div>
        <h1 className="text-[1.7rem] font-extrabold tracking-tight text-ink">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-[0.8rem] font-semibold text-text">
      {children}
    </label>
  );
}

const BADGE: Record<string, string> = {
  DaDat: "bg-gold-wash text-gold-deep border-gold/50",
  DaHoanThanh: "bg-good-wash text-good border-good/30",
  DaHuy: "bg-[#f1efe8] text-muted border-line",
};
const BADGE_TEXT: Record<string, string> = { DaDat: "Đã đặt", DaHoanThanh: "Đã hoàn thành", DaHuy: "Đã hủy" };

export function StatusBadge({ s }: { s: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BADGE[s] ?? BADGE.DaHuy}`}>
      {BADGE_TEXT[s] ?? s}
    </span>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal aria-label={title}>
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div className="pop panel relative max-h-[90vh] w-full max-w-lg overflow-auto p-6 shadow-2xl">
        <h2 className="mb-4 text-lg font-extrabold text-ink">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-6 py-14 text-center text-sm text-muted">{children}</div>;
}

export function Alert({ kind, title, children }: { kind: "warn" | "err" | "info" | "ok"; title?: string; children: React.ReactNode }) {
  const c = {
    warn: "border-danger bg-danger-wash text-danger",
    err: "border-danger bg-danger-wash text-danger",
    info: "border-gold bg-gold-wash text-gold-deep",
    ok: "border-good bg-good-wash text-good",
  }[kind];
  return (
    <div className={`rounded-lg border-l-4 px-4 py-3 text-sm ${c}`} role={kind === "warn" || kind === "err" ? "alert" : "status"}>
      {title && <div className="mb-0.5 font-bold">{title}</div>}
      {children}
    </div>
  );
}

export function Pager({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
      <span className="text-muted num">Trang {page}/{pages} · {total} lịch hẹn</span>
      <div className="flex gap-2">
        <button className="btn btn-line" disabled={page <= 1} onClick={() => onPage(page - 1)}>Trước</button>
        <button className="btn btn-line" disabled={page >= pages} onClick={() => onPage(page + 1)}>Sau</button>
      </div>
    </div>
  );
}

/** O tim kiem bat dong bo: go de tim, chon 1 ket qua. */
export function Picker<T>({
  label, placeholder, urlFor, value, onChange, getKey, primary, secondary, minChars = 1, disabled, hint,
}: {
  label: string; placeholder: string; urlFor: (q: string) => string | null; value: T | null; onChange: (v: T | null) => void;
  getKey: (v: T) => string | number; primary: (v: T) => string; secondary?: (v: T) => string; minChars?: number; disabled?: boolean; hint?: string;
}) {
  const id = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const dq = useDebounced(q, 250);
  const wrap = useRef<HTMLDivElement>(null);
  const url = open && !disabled && dq.trim().length >= minChars ? urlFor(dq.trim()) : null;
  const { data, loading, error } = useApi<T[]>(url);

  useEffect(() => {
    const h = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={wrap} className="relative">
      <label htmlFor={id} className="mb-1 block text-[0.8rem] font-semibold">{label}</label>
      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-md border border-gold bg-gold-wash px-3 py-2">
          <span className="min-w-0 truncate text-sm">
            <b>{primary(value)}</b>
            {secondary && <span className="ml-2 text-muted">{secondary(value)}</span>}
          </span>
          <button type="button" className="text-xs font-semibold text-gold-deep underline" onClick={() => { onChange(null); setQ(""); }} disabled={disabled}>
            Đổi
          </button>
        </div>
      ) : (
        <>
          <input
            id={id} className="field" placeholder={placeholder} value={q} disabled={disabled} autoComplete="off"
            onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          />
          {hint && !open && <p className="mt-1 text-xs text-muted">{hint}</p>}
          {open && !disabled && dq.trim().length >= minChars && (
            <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border border-line bg-paper shadow-xl" role="listbox">
              {loading && <li className="px-3 py-2 text-sm text-muted">Đang tìm…</li>}
              {error && <li className="px-3 py-2 text-sm text-danger">{error}</li>}
              {!loading && !error && data?.length === 0 && <li className="px-3 py-2 text-sm text-muted">Không tìm thấy kết quả.</li>}
              {data?.map((it) => (
                <li key={getKey(it)}>
                  <button type="button" role="option" aria-selected={false} className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-gold-wash"
                    onClick={() => { onChange(it); setOpen(false); setQ(""); }}>
                    <span className="font-semibold">{primary(it)}</span>
                    {secondary && <span className="truncate text-xs text-muted">{secondary(it)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export type Block = { start: string; end: string; label: string };

/** Truc thoi gian trong ngay cua PT: khung da dat (den), khung de xuat (vang) va cho trung (do soc). */
export function DayRail({ open, close, busy, mine, proposed, conflict }: {
  open: string; close: string; busy: Block[]; mine: Block[]; proposed?: { start: string; end: string } | null; conflict: boolean;
}) {
  const o = toMinutes(open);
  const c = toMinutes(close);
  const span = c - o;
  const pos = (s: string, e: string) => {
    const l = Math.max(0, ((toMinutes(s) - o) / span) * 100);
    const r = Math.min(100, ((toMinutes(e) - o) / span) * 100);
    return { left: `${l}%`, width: `${Math.max(0.8, r - l)}%` };
  };
  const ticks: number[] = [];
  for (let m = Math.ceil(o / 120) * 120; m <= c; m += 120) ticks.push(m);
  return (
    <div>
      <div className="relative h-16 rounded-md border border-line bg-wash" aria-label="Lịch PT trong ngày">
        {ticks.map((m) => (
          <span key={m} className="absolute top-0 h-full border-l border-dashed border-line" style={{ left: `${((m - o) / span) * 100}%` }} />
        ))}
        {mine.map((b, i) => (
          <div key={"m" + i} title={`Hội viên đã có lịch ${b.start}–${b.end} (${b.label})`} className="absolute bottom-1 h-3 rounded-sm border border-dashed border-gold-deep bg-gold-wash" style={pos(b.start, b.end)} />
        ))}
        {busy.map((b, i) => (
          <div key={i} title={`${b.start}–${b.end} · ${b.label}`} className="absolute top-1 h-8 overflow-hidden rounded-sm bg-ink px-1 text-[10px] leading-8 text-gold-bright" style={pos(b.start, b.end)}>
            {b.start}
          </div>
        ))}
        {proposed && toMinutes(proposed.end) > toMinutes(proposed.start) && (
          <div
            className={`absolute -inset-y-0.5 rounded-sm border-2 ${conflict ? "hatch border-danger" : "border-gold-deep bg-gold-bright/70"}`}
            style={pos(proposed.start, proposed.end)}
            aria-label="Khung giờ đang chọn"
          />
        )}
      </div>
      <div className="relative mt-1 h-4 text-[11px] text-muted num">
        {ticks.map((m) => (
          <span key={m} className="absolute -translate-x-1/2" style={{ left: `${((m - o) / span) * 100}%` }}>
            {String(m / 60).padStart(2, "0")}h
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm bg-ink" />PT đã có lịch</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm border-2 border-gold-deep bg-gold-bright/70" />Khung đang chọn</span>
        <span className="flex items-center gap-1.5"><i className="hatch inline-block h-3 w-3 rounded-sm border-2 border-danger" />Trùng lịch</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm border border-dashed border-gold-deep bg-gold-wash" />Hội viên bận</span>
      </div>
    </div>
  );
}
