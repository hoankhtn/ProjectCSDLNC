"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { GoiDichVu, HoaDonGanDay, HoiVien, ThanhToanKetQua, TonKhoRow } from "@/lib/types";
import { HINH_THUC_TT, HINH_THUC_TT_LABEL, fmtDateTime, fmtMoney } from "@/lib/util";
import { Alert, Empty, Label, PageHead, Picker } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function ThanhToanPage() {
  const toast = useToast();
  const { maCN, tenCN } = useBranch();
  const [mode, setMode] = useState<"goi" | "sanPham">("goi");
  const [hv, setHv] = useState<HoiVien | null>(null);
  const [maGoi, setMaGoi] = useState<number>(0);
  const [maSP, setMaSP] = useState<number>(0);
  const [soLuong, setSoLuong] = useState(1);
  const [giamGia, setGiamGia] = useState(0);
  const [hinhThuc, setHinhThuc] = useState<(typeof HINH_THUC_TT)[number]>("VNPay");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ThanhToanKetQua | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { data: gois } = useApi<GoiDichVu[]>(`/api/goi?maCN=${maCN}`);
  const { data: sps, reload: reloadSp } = useApi<TonKhoRow[]>(`/api/ton-kho?maCN=${maCN}`);
  const { data: recent, reload: reloadHd } = useApi<HoaDonGanDay[]>(`/api/thanh-toan?maCN=${maCN}&limit=20`);

  const sellableGois = (gois ?? []).filter((g) => g.banTaiChiNhanh);
  const selGoi = sellableGois.find((g) => g.maGoi === maGoi) ?? sellableGois[0];
  const selSP = (sps ?? []).find((p) => p.maSP === maSP) ?? sps?.[0];

  const tamTinh = mode === "goi" ? (selGoi?.giaTien ?? 0) : (selSP?.giaBan ?? 0) * soLuong;
  const giamGiaApDung = Math.min(tamTinh, giamGia);
  const thucThu = Math.max(0, tamTinh - giamGiaApDung);
  const diemDuKien = Math.floor(thucThu / 100000);

  async function submit() {
    if (!hv) return;
    setBusy(true); setErr(null); setResult(null);
    try {
      const payload = mode === "goi"
      ? { loai: "goi", maHV: hv.maHV, maCN, maGoi: selGoi?.maGoi, giamGia: giamGiaApDung, hinhThucThanhToan: hinhThuc }
      : { loai: "sanPham", maHV: hv.maHV, maCN, maSP: selSP?.maSP, soLuong, giamGia: giamGiaApDung, hinhThucThanhToan: hinhThuc };
      const r = await api<ThanhToanKetQua>("/api/thanh-toan", { method: "POST", json: payload });
      setResult(r);
      toast("ok", `Lập hóa đơn #${r.maHD} thành công (+${r.diemCong} điểm Loyalty).`);
      reloadHd(); reloadSp();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar extra={<span className="text-xs font-semibold text-gold-deep">Vấn đề 4: Cộng gia tăng điểm &amp; nâng hạng (1đ = 100.000₫)</span>} />
      <PageHead
        title="Thanh toán & Lập hóa đơn"
        sub={`Bán gói dịch vụ (sp_ThanhToanGoiTap) và sản phẩm bán lẻ (sp_BanSanPham) tại ${tenCN}. Không quét lại 12 tháng hóa đơn khi in bill.`}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="panel space-y-5 p-5">
          <div className="inline-flex rounded-md border border-line p-0.5" role="tablist">
            {([["goi", "Bán gói tập / dịch vụ"], ["sanPham", "Bán sản phẩm bán lẻ"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setErr(null); setResult(null); }}
                className={`rounded px-4 py-1.5 text-sm font-semibold ${mode === k ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>{l}</button>
            ))}
          </div>

          <Picker<HoiVien>
            label="Hội viên thanh toán" placeholder="Tìm tên, SĐT, CCCD hoặc mã hội viên…"
            value={hv} onChange={(v) => { setHv(v); setResult(null); setErr(null); }}
            urlFor={(q) => `/api/hoi-vien?q=${encodeURIComponent(q)}`}
            getKey={(h) => h.maHV} primary={(h) => h.hoTen}
            secondary={(h) => `#${h.maHV} · ${h.tenHang ?? "Silver"} · ${h.diemLoyalty ?? 0} điểm`}
          />

          {mode === "goi" ? (
            <div>
              <Label htmlFor="tt-goi">Gói dịch vụ (đủ điều kiện bán tại {tenCN})</Label>
              <select id="tt-goi" className="field" value={selGoi?.maGoi ?? ""} onChange={(e) => setMaGoi(Number(e.target.value))}>
                {sellableGois.map((g) => (
                  <option key={g.maGoi} value={g.maGoi}>{g.tenGoi} — {fmtMoney(g.giaTien)} ({g.thoiHanThang}T{g.soBuoiPT ? `, ${g.soBuoiPT} buổi PT` : ""})</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
              <div>
                <Label htmlFor="tt-sp">Sản phẩm bán lẻ</Label>
                <select id="tt-sp" className="field" value={selSP?.maSP ?? ""} onChange={(e) => setMaSP(Number(e.target.value))}>
                  {sps?.map((p) => (
                    <option key={p.maSP} value={p.maSP}>{p.tenSP} — {fmtMoney(p.giaBan)} (tồn: {p.soLuongTon})</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="tt-sl">Số lượng</Label>
                <input id="tt-sl" type="number" min={1} max={selSP?.soLuongTon || 1} className="field num" value={soLuong} onChange={(e) => setSoLuong(Math.max(1, Number(e.target.value)))} />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tt-ht">Hình thức thanh toán</Label>
              <select id="tt-ht" className="field" value={hinhThuc} onChange={(e) => setHinhThuc(e.target.value as (typeof HINH_THUC_TT)[number])}>
                {HINH_THUC_TT.map((h) => <option key={h} value={h}>{HINH_THUC_TT_LABEL[h]}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="tt-gg">Giảm giá (₫)</Label>
              <input id="tt-gg" type="number" min={0} max={tamTinh} step={50000} className="field num" value={giamGia} onChange={(e) => setGiamGia(Math.min(tamTinh, Math.max(0, Number(e.target.value))))} />
            </div>
          </div>

          {err && <Alert kind="err">{err}</Alert>}
          {result && (
            <Alert kind="ok" title={`Lập hóa đơn #${result.maHD} thành công (${result.elapsedMs} ms)`}>
              Thực thu: <b>{fmtMoney(result.tongTien)}</b> · Điểm cộng: <b>+{result.diemCong} điểm</b>
              {result.tenHangMoi && <> · Hạng hiện tại: <b>{result.tenHangMoi}</b></>}
            </Alert>
          )}
        </section>

        <section className="panel flex flex-col justify-between bg-ink p-6 text-white">
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-gold-bright">Tóm tắt hóa đơn</div>
            <div className="space-y-2 border-b border-white/15 pb-4 text-sm">
              <div className="flex justify-between"><span className="text-white/65">Hội viên</span><span className="font-semibold">{hv ? hv.hoTen : "Chưa chọn"}</span></div>
              <div className="flex justify-between"><span className="text-white/65">Hạng &amp; Điểm cũ</span><span className="num">{hv ? `${hv.tenHang ?? "Silver"} · ${hv.diemLoyalty ?? 0}đ` : "—"}</span></div>
              <div className="flex justify-between"><span className="text-white/65">Chi tiêu năm cũ</span><span className="num">{hv?.tongChiTieuNam !== undefined ? fmtMoney(hv.tongChiTieuNam) : "—"}</span></div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-white/65">Tạm tính</span><span className="num">{fmtMoney(tamTinh)}</span></div>
              <div className="flex justify-between"><span className="text-white/65">Giảm giá</span><span className="num">-{fmtMoney(giamGiaApDung)}</span></div>
              <div className="flex justify-between pt-2 text-lg font-black"><span>Thực thu</span><span className="text-gold-bright num">{fmtMoney(thucThu)}</span></div>
              <div className="flex justify-between text-xs text-gold-bright/90"><span>Điểm Loyalty cộng thêm</span><span className="font-bold num">+{diemDuKien} điểm</span></div>
            </div>
          </div>
          <button className="btn btn-gold mt-6 w-full !py-3" disabled={busy || !hv || (mode === "goi" ? !selGoi : !selSP)} onClick={submit}>
            {busy ? "Đang xử lý giao dịch…" : "Xác nhận thanh toán"}
          </button>
        </section>
      </div>

      <section className="panel overflow-hidden">
        <div className="border-b border-line px-5 py-3 text-sm font-bold text-ink">Hóa đơn gần đây tại {tenCN}</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr><th className="th">Mã HĐ</th><th className="th">Ngày lập</th><th className="th">Hội viên</th><th className="th">Nội dung</th><th className="th">Hình thức</th><th className="th text-right">Tổng tiền</th></tr>
            </thead>
            <tbody>
              {recent?.map((h) => (
                <tr key={h.maHD} className="hover:bg-gold-wash/40">
                  <td className="td text-xs text-muted num">#{h.maHD}</td>
                  <td className="td text-xs text-muted num">{fmtDateTime(h.ngayLap)}</td>
                  <td className="td font-semibold text-ink">{h.tenHV}</td>
                  <td className="td text-xs">{h.noiDung}</td>
                  <td className="td text-xs">{HINH_THUC_TT_LABEL[h.hinhThucThanhToan ?? ""] ?? h.hinhThucThanhToan}</td>
                  <td className="td text-right font-bold num">{fmtMoney(h.tongTien)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {recent?.length === 0 && <Empty>Chưa có hóa đơn nào tại chi nhánh.</Empty>}
      </section>
    </div>
  );
}
