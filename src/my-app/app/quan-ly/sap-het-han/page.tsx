"use client";
import { useMemo, useState } from "react";
import { useApi } from "@/lib/client";
import type { SapHetHanKetQua } from "@/lib/types";
import { addDays, fmtDate, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, PageHead } from "@/components/ui";

function dayBadge(n: number) {
  if (n <= 1) return "bg-danger-wash text-danger border-danger/30";
  if (n <= 3) return "bg-gold-bright text-ink border-gold-deep";
  return "bg-gold-wash text-gold-deep border-gold/50";
}

export default function SapHetHanPage() {
  const [ngay, setNgay] = useState(todayLocal());
  const [soNgay, setSoNgay] = useState(7);
  const [loai, setLoai] = useState("");
  const [hideRenew, setHideRenew] = useState(false);
  const [q, setQ] = useState("");
  const { data, loading, error } = useApi<SapHetHanKetQua>(`/api/sap-het-han?ngay=${ngay}&soNgay=${soNgay}`);

  const loaiList = useMemo(() => Array.from(new Set((data?.rows ?? []).map((r) => r.loaiGoi ?? "Khác"))).sort(), [data]);
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (data?.rows ?? []).filter(
      (r) => (!loai || (r.loaiGoi ?? "Khác") === loai) && (!hideRenew || !r.daGiaHan) && (!k || r.hoTen.toLowerCase().includes(k) || (r.sdt ?? "").includes(k) || String(r.maHV) === k),
    );
  }, [data, loai, hideRenew, q]);

  const stats = useMemo(() => {
    const perDay = Array.from({ length: soNgay + 1 }, () => 0);
    const perLoai = new Map<string, number>();
    let ptLeft = 0;
    for (const r of rows) {
      if (r.conLaiNgay >= 0 && r.conLaiNgay <= soNgay) perDay[r.conLaiNgay]++;
      perLoai.set(r.loaiGoi ?? "Khác", (perLoai.get(r.loaiGoi ?? "Khác") ?? 0) + 1);
      ptLeft += r.soBuoiPTConLai;
    }
    return {
      perDay, ptLeft,
      perLoai: Array.from(perLoai.entries()).sort((a, b) => b[1] - a[1]),
      hv: new Set(rows.map((r) => r.maHV)).size,
      gap: rows.filter((r) => r.conLaiNgay <= 3 && !r.daGiaHan).length,
    };
  }, [rows, soNgay]);
  const max = Math.max(1, ...stats.perDay);
  const maxLoai = Math.max(1, ...stats.perLoai.map((x) => x[1]));

  function exportCsv() {
    const head = ["Mã HV", "Họ tên", "SĐT", "Email", "Hạng", "Gói", "Loại", "Ngày hết hạn", "Còn lại (ngày)", "Buổi PT còn lại", "Đã gia hạn"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = rows.map((r) => [r.maHV, r.hoTen, r.sdt, r.email, r.tenHang, r.tenGoi, r.loaiGoi, r.ngayHetHan, r.conLaiNgay, r.soBuoiPTConLai, r.daGiaHan ? "Có" : "Không"].map(esc).join(","));
    const blob = new Blob(["\ufeff" + [head.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `hoi-vien-sap-het-han-${ngay}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        title="Hội viên sắp hết hạn gói tập"
        sub={`Các gói còn hiệu lực sẽ hết hạn từ ${fmtDate(ngay)} đến ${fmtDate(addDays(ngay, soNgay))}. Dùng danh sách này để chăm sóc và mời gia hạn.`}
        right={<button className="btn btn-ink" disabled={!rows.length} onClick={exportCsv}>Xuất CSV</button>}
      />

      <section className="panel mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <div><Label htmlFor="ngay">Tính từ ngày</Label><input id="ngay" type="date" className="field" value={ngay} onChange={(e) => setNgay(e.target.value || todayLocal())} /></div>
        <div>
          <Label htmlFor="sn">Khoảng thời gian</Label>
          <select id="sn" className="field" value={soNgay} onChange={(e) => setSoNgay(Number(e.target.value))}>
            {[3, 7, 14, 30].map((n) => <option key={n} value={n}>{n} ngày tới</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="lo">Loại gói</Label>
          <select id="lo" className="field" value={loai} onChange={(e) => setLoai(e.target.value)}>
            <option value="">Tất cả</option>{loaiList.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div><Label htmlFor="q">Tìm hội viên</Label><input id="q" className="field" placeholder="Tên, SĐT, mã" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#c9a227]" checked={hideRenew} onChange={(e) => setHideRenew(e.target.checked)} />
          Ẩn người đã gia hạn
        </label>
      </section>

      {error && <Alert kind="err">{error}</Alert>}
      {loading && !data && <section className="panel"><Empty>Đang tải…</Empty></section>}

      {data && (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="panel bg-ink p-5 text-white">
              <div className="text-4xl font-black text-gold-bright num">{rows.length}</div>
              <div className="mt-1 text-sm text-white/75">gói sắp hết hạn trong {soNgay} ngày</div>
            </div>
            {[
              ["Hội viên cần liên hệ", stats.hv],
              ["Hết hạn trong 3 ngày, chưa gia hạn", stats.gap],
              ["Buổi PT còn chưa dùng", stats.ptLeft],
            ].map(([l, v]) => (
              <div key={l as string} className="panel border-t-[3px] border-t-gold-bright p-5">
                <div className="text-3xl font-extrabold text-ink num">{v}</div>
                <div className="mt-1 text-sm text-muted">{l}</div>
              </div>
            ))}
          </div>

          <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="panel p-5">
              <h2 className="mb-4 text-sm font-bold text-ink">Số gói hết hạn theo ngày</h2>
              <div className="flex h-40 items-end gap-1.5" role="img" aria-label="Biểu đồ số gói hết hạn theo ngày">
                {stats.perDay.map((n, i) => (
                  <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[11px] font-semibold num">{n || ""}</span>
                    <div className={`w-full rounded-t-sm ${i === 0 ? "bg-ink" : "bg-gold-bright"}`} style={{ height: `${(n / max) * 100}%`, minHeight: n ? 4 : 1, opacity: n ? 1 : 0.25 }} />
                    <span className="text-[10px] text-muted num">{addDays(ngay, i).slice(8)}/{addDays(ngay, i).slice(5, 7)}</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel p-5">
              <h2 className="mb-4 text-sm font-bold text-ink">Theo loại gói</h2>
              <div className="space-y-3">
                {stats.perLoai.length === 0 && <p className="text-sm text-muted">Không có dữ liệu.</p>}
                {stats.perLoai.map(([l, n]) => (
                  <div key={l}>
                    <div className="mb-1 flex justify-between text-sm"><span>{l}</span><b className="num">{n}</b></div>
                    <div className="h-2 rounded-full bg-gold-wash"><div className="h-2 rounded-full bg-gold-deep" style={{ width: `${(n / maxLoai) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Hội viên</th><th className="th">Liên hệ</th><th className="th">Gói</th>
                    <th className="th">Hết hạn</th><th className="th text-right">Buổi PT còn</th><th className="th">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.maHVGoi} className="hover:bg-gold-wash/40">
                      <td className="td font-semibold text-ink">{r.hoTen}<div className="text-xs font-normal text-muted num">#{r.maHV}{r.tenHang ? ` · hạng ${r.tenHang}` : ""}</div></td>
                      <td className="td num">{r.sdt}<div className="text-xs text-muted">{r.email}</div></td>
                      <td className="td">{r.tenGoi}<div className="text-xs text-muted">{r.loaiGoi}</div></td>
                      <td className="td">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold num ${dayBadge(r.conLaiNgay)}`}>
                          {r.conLaiNgay === 0 ? "Hôm nay" : `Còn ${r.conLaiNgay} ngày`}
                        </span>
                        <div className="mt-0.5 text-xs text-muted num">{fmtDate(r.ngayHetHan)}</div>
                      </td>
                      <td className="td text-right num">{r.soBuoiPTConLai}</td>
                      <td className="td">{r.daGiaHan ? <span className="text-xs font-semibold text-good">Đã có gói mới</span> : <span className="text-xs text-muted">Cần mời gia hạn</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length === 0 && <Empty>Không có hội viên nào sắp hết hạn theo bộ lọc này.</Empty>}
          </section>
        </>
      )}
    </div>
  );
}
