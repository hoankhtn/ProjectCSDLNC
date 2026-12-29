"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { NhatKyDoiSoatRow, PhanBoHangRow, TopGoi6ThangRow } from "@/lib/types";
import { fmtDateTime, fmtMoney, todayLocal } from "@/lib/util";
import { Alert, Empty, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

type Resp = {
  ngay: string;
  topGoi6Thang: TopGoi6ThangRow[];
  phanBoHang: PhanBoHangRow[];
  nhatKyDoiSoat: NhatKyDoiSoatRow[];
};

const TIER_COLORS = ["#94a3b8", "#c9a227", "#0a0a0a", "#3b82f6", "#7c3aed"];

export default function PhanTichCongTyPage() {
  const toast = useToast();
  const [ngay, setNgay] = useState(todayLocal());
  const { data, loading, error, reload } = useApi<Resp>(`/api/phan-tich-cong-ty?ngay=${ngay}`);
  const [busy, setBusy] = useState(false);
  const [dsResult, setDsResult] = useState<{ ngayDoiSoat: string; soHoiVienDieuChinh: number; elapsedMs: number } | null>(null);

  async function runReconcile() {
    setBusy(true);
    try {
      const r = await api<{ ngayDoiSoat: string; soHoiVienDieuChinh: number; elapsedMs: number }>("/api/doi-soat-loyalty", {
        method: "POST", json: { ngay },
      });
      setDsResult(r);
      toast("ok", `Đã đối soát xong: điều chỉnh ${r.soHoiVienDieuChinh} hội viên (${r.elapsedMs} ms).`);
      reload();
    } catch (e) {
      toast("err", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const maxPkg = Math.max(1, ...(data?.topGoi6Thang.map((g) => g.doanhThu) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead
        title="Gói dịch vụ top 6 tháng & Phân bổ hạng hội viên"
        sub="Báo cáo Cấp Công ty & Giải quyết Vấn đề 4: cập nhật gia tăng điểm/hạng khi thanh toán và chạy tác vụ đối soát hằng đêm (sp_DoiSoatDem)."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" aria-label="Ngày tham chiếu" className="field !w-auto !py-1.5 text-xs" value={ngay} onChange={(e) => setNgay(e.target.value || todayLocal())} />
            <button className="btn btn-gold" disabled={busy} onClick={runReconcile}>
              {busy ? "Đang đối soát…" : "Chạy sp_DoiSoatDem"}
            </button>
          </div>
        }
      />

      {error && <Alert kind="err">{error}</Alert>}
      {dsResult && (
        <Alert kind="ok" title={`Đối soát cửa sổ 12 tháng hoàn tất (${dsResult.elapsedMs} ms)`}>
          Ngày mốc: <b>{dsResult.ngayDoiSoat}</b> · Số hội viên phát hiện sai lệch và đã cập nhật lại chi tiêu / điểm / hạng: <b>{dsResult.soHoiVienDieuChinh}</b>.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Top goi dich vu 6 thang */}
        <section className="panel p-5">
          <h2 className="text-base font-extrabold text-ink">Gói dịch vụ doanh thu cao nhất (6 tháng gần nhất)</h2>
          <p className="mb-4 text-xs text-muted">180 ngày tính đến {ngay} · Tổng hợp từ HOA_DON & CHI_TIET_HOA_DON.</p>
          {loading && !data && <Empty>Đang tải…</Empty>}
          <div className="space-y-3">
            {data?.topGoi6Thang.map((g, idx) => (
              <div key={g.maGoi} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-semibold text-ink">
                    <span className="mr-2 text-xs text-muted num">#{idx + 1}</span>
                    {g.tenGoi} <span className="ml-1 text-xs font-normal text-muted">({g.loaiGoi})</span>
                  </span>
                  <span className="shrink-0 font-bold text-ink num">{fmtMoney(g.doanhThu)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 flex-1 overflow-hidden rounded bg-wash">
                    <div className={`h-full rounded ${idx === 0 ? "bg-ink" : "bg-gold-bright"}`} style={{ width: `${Math.max(2, (g.doanhThu / maxPkg) * 100)}%` }} />
                  </div>
                  <span className="w-24 text-right text-xs text-muted num">{g.soLuongBan} lượt · {g.tyTrong}%</span>
                </div>
              </div>
            ))}
          </div>
          {data?.topGoi6Thang.length === 0 && <Empty>Chưa có doanh thu gói trong 6 tháng gần nhất.</Empty>}
        </section>

        {/* Ty le phan bo hang hoi vien */}
        <section className="panel p-5">
          <h2 className="text-base font-extrabold text-ink">Tỷ lệ phân bổ hạng hội viên</h2>
          <p className="mb-4 text-xs text-muted">Đọc trực tiếp danh mục HANG_HOI_VIEN & cột phi chuẩn hóa HOI_VIEN.MaHang (1 điểm = 100.000 ₫).</p>
          {data && (
            <>
              <div className="mb-5 flex h-8 overflow-hidden rounded-lg border border-line">
                {data.phanBoHang.map((h, i) => (
                  <div
                    key={h.maHang}
                    title={`${h.tenHang}: ${h.soHoiVien} HV (${h.tyLe}%)`}
                    style={{ width: `${Math.max(h.soHoiVien ? 3 : 0, h.tyLe)}%`, background: TIER_COLORS[i % TIER_COLORS.length] }}
                  />
                ))}
              </div>
              <div className="space-y-3">
                {data.phanBoHang.map((h, i) => (
                  <div key={h.maHang} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-wash/60 px-4 py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="inline-block h-3.5 w-3.5 rounded-sm" style={{ background: TIER_COLORS[i % TIER_COLORS.length] }} />
                      <div>
                        <div className="font-bold text-ink">{h.tenHang}</div>
                        <div className="text-xs text-muted num">Ngưỡng ≥ {fmtMoney(h.nguongChiTieuToiThieu)}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-ink num">{h.soHoiVien} HV · {h.tyLe}%</div>
                      <div className="text-xs text-muted num">TB {fmtMoney(h.chiTieuTB)}/năm</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Nhat ky doi soat dem */}
      <section className="panel overflow-hidden">
        <div className="border-b border-line p-5">
          <h2 className="text-base font-extrabold text-ink">Nhật ký đối soát đêm (NHAT_KY_DOI_SOAT)</h2>
          <p className="text-xs text-muted">Ghi nhận mọi trường hợp chi tiêu 12 tháng, điểm Loyalty hoặc hạng hội viên bị lệch và được sp_DoiSoatDem sửa về đúng.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr>
                <th className="th">Thời điểm</th>
                <th className="th">Hội viên</th>
                <th className="th text-right">Chi tiêu (Cũ → Mới)</th>
                <th className="th text-right">Điểm (Cũ → Mới)</th>
                <th className="th">Hạng (Cũ → Mới)</th>
                <th className="th">Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {data?.nhatKyDoiSoat.map((d) => (
                <tr key={d.maDoiSoat} className="hover:bg-gold-wash/40">
                  <td className="td whitespace-nowrap text-xs text-muted num">{fmtDateTime(d.thoiDiem)}</td>
                  <td className="td font-semibold text-ink">{d.hoTen} <span className="text-xs font-normal text-muted num">#{d.maHV}</span></td>
                  <td className="td text-right num">
                    <span className="text-muted line-through">{fmtMoney(d.chiTieuCu)}</span> → <b>{fmtMoney(d.chiTieuMoi)}</b>
                  </td>
                  <td className="td text-right num">
                    <span className="text-muted">{d.diemCu}</span> → <b>{d.diemMoi}</b>
                  </td>
                  <td className="td">
                    <span className="text-muted">{d.tenHangCu ?? "—"}</span> → <b className="text-gold-deep">{d.tenHangMoi ?? "—"}</b>
                  </td>
                  <td className="td text-xs text-muted">{d.ghiChu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && data.nhatKyDoiSoat.length === 0 && (
          <Empty>Chưa có bản ghi đối soát nào. Bấm nút <b>Chạy sp_DoiSoatDem</b> ở góc trên để kiểm tra &amp; sửa sai lệch.</Empty>
        )}
      </section>
    </div>
  );
}
