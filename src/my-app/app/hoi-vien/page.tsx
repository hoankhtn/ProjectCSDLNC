"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useApi } from "@/lib/client";
import type { GoiCuaToi, LichSuKetQua, Me } from "@/lib/types";
import { fmtDate, todayLocal } from "@/lib/util";
import { Alert, Empty } from "@/components/ui";

export default function Page() {
  const { data: me } = useApi<Me>("/api/auth/toi");
  const { data: goi, error } = useApi<GoiCuaToi[]>("/api/toi/goi");
  const { data: lich } = useApi<LichSuKetQua>(`/api/lich-hen?trangThai=DaDat&tu=${todayLocal()}&pageSize=50`);
  const sapToi = useMemo(() => (lich?.rows ?? []).filter((r) => r.coTheHuy).reverse().slice(0, 3), [lich]);
  const con = (goi ?? []).filter((g) => g.trangThai === "ConHieuLuc");
  const het = (goi ?? []).filter((g) => g.trangThai !== "ConHieuLuc");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.7rem] font-extrabold tracking-tight text-ink">Xin chào, {me?.hoTen ?? "…"}</h1>
        <div className="mt-2 h-1 w-12 bg-gold-bright" />
      </div>
      {error && <Alert kind="err">{error}</Alert>}

      <section>
        <h2 className="mb-3 text-sm font-bold text-ink">Gói tập của tôi</h2>
        {goi && con.length === 0 && <div className="panel"><Empty>Bạn chưa có gói tập nào còn hiệu lực. Hãy liên hệ quầy lễ tân để đăng ký.</Empty></div>}
        <div className="grid gap-4 sm:grid-cols-2">
          {con.map((g) => (
            <div key={g.maHVGoi} className="panel border-l-[4px] border-l-gold-bright p-5">
              <div className="font-extrabold text-ink">{g.tenGoi}</div>
              <div className="mt-0.5 text-xs text-muted">{g.loaiGoi}</div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div><div className="text-2xl font-extrabold text-ink num">{g.conLaiNgay}</div><div className="text-xs text-muted">ngày còn lại</div></div>
                <div><div className="text-2xl font-extrabold text-gold-deep num">{g.soBuoiPTConLai}</div><div className="text-xs text-muted">buổi PT còn lại</div></div>
              </div>
              <div className="mt-3 text-xs text-muted num">{fmtDate(g.ngayBatDau)} → {fmtDate(g.ngayHetHan)}</div>
              {g.conLaiNgay <= 7 && <div className="mt-3 rounded bg-gold-wash px-2.5 py-1.5 text-xs font-semibold text-gold-deep">Sắp hết hạn — liên hệ lễ tân để gia hạn</div>}
            </div>
          ))}
        </div>
        {het.length > 0 && <p className="mt-3 text-xs text-muted">Đã hết hạn/hết buổi: {het.map((g) => `${g.tenGoi} (${fmtDate(g.ngayHetHan)})`).join(", ")}</p>}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-bold text-ink">Buổi tập sắp tới</h2>
          <Link href="/hoi-vien/lich-hen" className="text-xs font-semibold text-gold-deep underline">Xem tất cả</Link>
        </div>
        {lich && sapToi.length === 0 && <div className="panel"><Empty>Bạn chưa đặt buổi PT nào sắp tới.</Empty></div>}
        <div className="space-y-3">
          {sapToi.map((r) => (
            <div key={r.maLH} className="panel flex items-center justify-between gap-4 p-4">
              <div>
                <div className="font-bold text-ink num">{fmtDate(r.ngay)} · {r.gioBatDau}–{r.gioKetThuc}</div>
                <div className="text-sm text-muted">{r.tenPT} · {r.tenCN}</div>
              </div>
            </div>
          ))}
        </div>
        <Link href="/hoi-vien/dat-lich" className="btn btn-gold mt-4">+ Đặt lịch PT mới</Link>
      </section>
    </div>
  );
}
