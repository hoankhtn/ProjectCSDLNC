"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { CheckInBaoCao, CheckInKetQua, HoiVien, ThietBi } from "@/lib/types";
import { fmtDateTime, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, PageHead, Picker } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function CheckInPage() {
  const toast = useToast();
  const { maCN, tenCN } = useBranch();
  const [ngay, setNgay] = useState(todayLocal());
  const [gio, setGio] = useState<string>("");
  const [hv, setHv] = useState<HoiVien | null>(null);
  const [pickedTB, setMaTB] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [lastRes, setLastRes] = useState<{ ok: boolean; text: string; ms?: number } | null>(null);

  const { data: tbs } = useApi<ThietBi[]>(`/api/thiet-bi?maCN=${maCN}`);
  const maTB = tbs?.some((t) => t.maTB === pickedTB) ? pickedTB : (tbs?.[0]?.maTB ?? 0);

  const qs = new URLSearchParams({ maCN: String(maCN), ngay, ...(gio !== "" ? { gio } : {}) });
  const { data: report, loading, error, reload } = useApi<CheckInBaoCao>(`/api/check-in?${qs}`);

  async function doCheckIn() {
    if (!hv || !maTB) return;
    setBusy(true); setLastRes(null);
    const t0 = performance.now();
    try {
      const r = await api<CheckInKetQua>("/api/check-in", { method: "POST", json: { maHV: hv.maHV, maTB } });
      const totalMs = Number((performance.now() - t0).toFixed(1));
      setLastRes({
        ok: true,
        ms: r.elapsedMs,
        text: `MỞ CỬA CHO ${r.tenHV} (#${r.maHV}) tại ${r.tenCN} · DB: ${r.elapsedMs} ms (HTTP: ${totalMs} ms)${r.goiHopLe ? ` · Gói: ${r.goiHopLe}` : ""}`,
      });
      toast("ok", `Check-in thành công #${r.maCheckIn} (${r.elapsedMs} ms)`);
      reload();
    } catch (e) {
      setLastRes({ ok: false, text: (e as Error).message });
      toast("err", (e as Error).message);
    } finally { setBusy(false); }
  }

  async function doCheckOut(maHV: number) {
    try {
      await api("/api/check-out", { method: "POST", json: { maHV } });
      toast("ok", `Đã check-out hội viên #${maHV}.`);
      reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  const maxLuot = Math.max(1, ...(report?.theoGio.map((h) => h.soLuot) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar extra={<span className="text-xs font-semibold text-gold-deep">Vấn đề 1 (Xác thực &lt; 50ms) · Vấn đề 3 (Partition theo tháng)</span>} />
      <PageHead
        title="Check-in cổng & Lưu lượng theo khung giờ"
        sub={`Quét thẻ/QR qua sp_CheckIn_HoiVien + Filtered Covering Index IX_HVGoi_CheckIn tại ${tenCN}. Danh sách dùng khoảng nửa mở SARGable [Từ, Đến) để loại bỏ partition không liên quan.`}
      />

      {/* Quay check-in / check-out nhanh */}
      <section className="panel space-y-4 p-5">
        <h2 className="text-sm font-extrabold text-ink">Cổng kiểm soát vào / ra</h2>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-end">
          <Picker<HoiVien>
            label="Hội viên quét thẻ / QR" placeholder="Nhập tên, SĐT, CCCD hoặc mã hội viên…"
            value={hv} onChange={(v) => { setHv(v); setLastRes(null); }}
            urlFor={(q) => `/api/hoi-vien?q=${encodeURIComponent(q)}`}
            getKey={(h) => h.maHV} primary={(h) => h.hoTen}
            secondary={(h) => `#${h.maHV}${h.tenHang ? " · " + h.tenHang : ""}`}
          />
          <div>
            <Label htmlFor="tb">Thiết bị / Cửa kiểm soát</Label>
            <select id="tb" className="field" value={maTB} onChange={(e) => setMaTB(Number(e.target.value))}>
              {tbs?.map((t) => <option key={t.maTB} value={t.maTB}>{t.tenTB} ({t.loaiTB})</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-gold" disabled={busy || !hv || !maTB} onClick={doCheckIn}>
              {busy ? "Đang xác thực…" : "Check-in"}
            </button>
            <button className="btn btn-line" disabled={busy || !hv} onClick={() => hv && doCheckOut(hv.maHV)}>
              Check-out
            </button>
          </div>
        </div>
        {lastRes && (
          <Alert kind={lastRes.ok ? "ok" : "err"} title={lastRes.ok ? (lastRes.ms !== undefined && lastRes.ms < 50 ? "✓ Đạt mục tiêu < 50 ms" : "Check-in thành công") : "Từ chối vào cửa"}>
            {lastRes.text}
          </Alert>
        )}
      </section>

      {/* Thong ke luot check-in theo khung gio */}
      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-ink">Lượt check-in trong ngày theo khung giờ</h2>
            <p className="text-xs text-muted">
              Khung cao điểm 17:00–20:00 được tô đậm. Bấm vào cột giờ để lọc danh sách bên dưới.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" aria-label="Ngày xem check-in" className="field !w-auto !py-1.5 text-xs" value={ngay} onChange={(e) => setNgay(e.target.value || todayLocal())} />
            {gio !== "" && <button className="btn btn-line !px-2.5 !py-1 !text-xs" onClick={() => setGio("")}>Bỏ lọc {gio}h</button>}
            {report && <span className="rounded bg-good-wash px-2.5 py-1 text-xs font-semibold text-good num">Truy vấn: {report.elapsedMs} ms</span>}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-wash p-3.5"><div className="text-2xl font-extrabold text-ink num">{report?.tongLuot ?? "—"}</div><div className="text-xs text-muted">Tổng lượt check-in ngày</div></div>
          <div className="rounded-lg border border-line bg-wash p-3.5"><div className="text-2xl font-extrabold text-gold-deep num">{report?.dangTrongPhong ?? "—"}</div><div className="text-xs text-muted">Đang có mặt (chưa check-out)</div></div>
          <div className="rounded-lg border border-line bg-wash p-3.5"><div className="text-2xl font-extrabold text-ink num">{report?.theoGio.filter((h) => h.gio >= 17 && h.gio < 20).reduce((s, h) => s + h.soLuot, 0) ?? "—"}</div><div className="text-xs text-muted">Lượt khung cao điểm 17h–20h</div></div>
        </div>

        {error && <Alert kind="err">{error}</Alert>}
        <div className="grid grid-cols-9 gap-1.5 pt-2 sm:grid-cols-18">
          {report?.theoGio.map((h) => {
            const peak = h.gio >= 17 && h.gio < 20;
            const active = gio === String(h.gio);
            const pct = h.soLuot ? Math.max(12, Math.round((h.soLuot / maxLuot) * 100)) : 4;
            return (
              <button
                key={h.gio}
                type="button"
                onClick={() => setGio(active ? "" : String(h.gio))}
                title={`${h.gio}:00 – ${h.soLuot} lượt (${h.soHoiVien} HV)`}
                className={`group flex flex-col items-center gap-1 rounded p-1 ${active ? "bg-gold-wash ring-2 ring-gold-deep" : "hover:bg-wash"}`}
              >
                <span className="text-[10px] font-semibold text-muted num">{h.soLuot || ""}</span>
                <div className="flex h-24 w-full items-end rounded bg-wash/80">
                  <div className={`w-full rounded-t transition-all ${peak ? "bg-ink" : "bg-gold-bright"}`} style={{ height: `${pct}%` }} />
                </div>
                <span className={`text-[10px] num ${peak ? "font-bold text-ink" : "text-muted"}`}>{h.gio}h</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-muted">
          Lưu ý (Báo cáo GĐ2 mục 3.4d): Biểu đồ phản ánh <b>số lượt check-in theo giờ</b>; để tính tỷ lệ lấp đầy thật sự cần thêm danh mục sức chứa từng phòng tập.
        </p>
      </section>

      {/* Danh sach luot check-in */}
      <section className="panel overflow-hidden">
        <div className="border-b border-line px-5 py-3 text-sm font-bold text-ink">
          Danh sách hội viên check-in {gio !== "" ? `lúc ${gio}:00–${gio}:59` : "trong ngày"} ({report?.rows.length ?? 0} dòng gần nhất)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr>
                <th className="th">Mã</th><th className="th">Hội viên</th><th className="th">Cửa kiểm soát</th>
                <th className="th">Giờ vào</th><th className="th">Giờ ra</th><th className="th" />
              </tr>
            </thead>
            <tbody>
              {report?.rows.map((c) => (
                <tr key={c.maCheckIn} className="hover:bg-gold-wash/40">
                  <td className="td text-xs text-muted num">#{c.maCheckIn}</td>
                  <td className="td font-semibold text-ink">{c.tenHV} <span className="text-xs font-normal text-muted num">#{c.maHV}</span></td>
                  <td className="td text-xs text-muted">{c.tenTB}</td>
                  <td className="td num">{fmtDateTime(c.thoiGianVao)}</td>
                  <td className="td num">{c.thoiGianRa ? fmtDateTime(c.thoiGianRa) : <span className="rounded-full bg-gold-wash px-2 py-0.5 text-xs font-semibold text-gold-deep">Đang tập</span>}</td>
                  <td className="td text-right">
                    {!c.thoiGianRa && <button className="btn btn-line !px-2.5 !py-1 !text-xs" onClick={() => doCheckOut(c.maHV)}>Check-out</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && report?.rows.length === 0 && <Empty>Chưa có lượt check-in nào trong khoảng thời gian đã chọn.</Empty>}
      </section>
    </div>
  );
}
