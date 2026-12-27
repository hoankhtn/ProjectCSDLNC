"use client";
import { useMemo } from "react";
import { useApi } from "@/lib/client";
import type { LichSuKetQua, Me } from "@/lib/types";
import { addDays, fmtDate, todayLocal } from "@/lib/util";
import { Alert, Empty, PageHead } from "@/components/ui";

export default function Page() {
  const today = todayLocal();
  const { data: me } = useApi<Me>("/api/auth/toi");
  const { data, error } = useApi<LichSuKetQua>(`/api/lich-hen?trangThai=DaDat&tu=${today}&den=${addDays(today, 14)}&pageSize=100`);

  const days = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>["rows"]>();
    [...(data?.rows ?? [])].sort((a, b) => (a.ngay + a.gioBatDau).localeCompare(b.ngay + b.gioBatDau)).forEach((r) => {
      map.set(r.ngay, [...(map.get(r.ngay) ?? []), r]);
    });
    return Array.from(map.entries());
  }, [data]);
  const hom = data?.rows.filter((r) => r.ngay === today).length ?? 0;
  const tuan = data?.rows.filter((r) => r.ngay <= addDays(today, 6)).length ?? 0;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title={`Lịch dạy của ${me?.hoTen ?? "tôi"}`} sub="Các buổi PT 1-1 đã đặt trong 14 ngày tới. Chỉ hiển thị lịch của riêng bạn." />
      {error && <Alert kind="err">{error}</Alert>}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[["Hôm nay", hom], ["7 ngày tới", tuan], ["14 ngày tới", data?.rows.length ?? 0]].map(([l, v]) => (
          <div key={l as string} className="panel border-t-[3px] border-t-gold-bright p-5">
            <div className="text-3xl font-extrabold text-ink num">{v}</div>
            <div className="mt-1 text-sm text-muted">buổi · {l}</div>
          </div>
        ))}
      </div>
      {data && days.length === 0 && <section className="panel"><Empty>Chưa có buổi tập nào được đặt trong 14 ngày tới.</Empty></section>}
      <div className="space-y-5">
        {days.map(([d, rows]) => (
          <section key={d} className="panel overflow-hidden">
            <h2 className={`px-5 py-2.5 text-sm font-bold num ${d === today ? "bg-ink text-gold-bright" : "bg-wash text-ink"}`}>
              {d === today ? "Hôm nay · " : ""}{fmtDate(d)} <span className="font-normal opacity-70">· {rows.length} buổi</span>
            </h2>
            <ul>
              {rows.map((r) => (
                <li key={r.maLH} className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 first:border-t-0">
                  <span className="w-28 font-bold text-ink num">{r.gioBatDau}–{r.gioKetThuc}</span>
                  <span className="min-w-0 flex-1 truncate">{r.tenHV}</span>
                  <span className="hidden text-sm text-muted sm:block">{r.tenCN}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
