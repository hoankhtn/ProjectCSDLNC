"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { HieuSuatPTRow } from "@/lib/types";
import { fmtMoney, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, PageHead } from "@/components/ui";

export default function HieuSuatPTPage() {
  const { maCN, tenCN } = useBranch();
  const [curY, curM] = todayLocal().split("-").map(Number);
  const [thang, setThang] = useState(curM);
  const [nam, setNam] = useState(curY);

  const { data, loading, error } = useApi<HieuSuatPTRow[]>(`/api/hieu-suat-pt?maCN=${maCN}&thang=${thang}&nam=${nam}`);
  const tongBuoi = (data ?? []).reduce((s, r) => s + r.soBuoiHoanThanh, 0);
  const tongHH = (data ?? []).reduce((s, r) => s + r.tongHoaHong, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar extra={<span className="text-xs font-semibold text-gold-deep">Vấn đề 5: Đếm buổi đúng theo LICH_SU_CONG_TAC tại ngày tập</span>} />
      <PageHead
        title="Hiệu suất làm việc của HLV (PT)"
        sub={`Thống kê số buổi dạy hoàn thành, hoa hồng đúng chi nhánh lịch sử và điểm đánh giá từ hội viên tại ${tenCN}.`}
        right={
          <div className="flex items-end gap-2">
            <div><Label htmlFor="hs-m">Tháng</Label><select id="hs-m" className="field w-24 num !py-1.5" value={thang} onChange={(e) => setThang(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>T{m}</option>)}</select></div>
            <div><Label htmlFor="hs-y">Năm</Label><input id="hs-y" type="number" className="field w-24 num !py-1.5" value={nam} onChange={(e) => setNam(Number(e.target.value))} /></div>
          </div>
        }
      />

      {error && <Alert kind="err">{error}</Alert>}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel border-t-[3px] border-t-gold-bright p-4"><div className="text-2xl font-extrabold text-ink num">{data?.length ?? "—"}</div><div className="text-xs text-muted">HLV công tác trong kỳ tại chi nhánh</div></div>
        <div className="panel border-t-[3px] border-t-gold-bright p-4"><div className="text-2xl font-extrabold text-ink num">{tongBuoi}</div><div className="text-xs text-muted">Tổng buổi PT hoàn thành</div></div>
        <div className="panel border-t-[3px] border-t-gold-bright p-4"><div className="text-2xl font-extrabold text-gold-deep num">{fmtMoney(tongHH)}</div><div className="text-xs text-muted">Tổng hoa hồng phát sinh tại CN</div></div>
      </div>

      <section className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr>
                <th className="th">HLV (PT)</th><th className="th text-right">Hoàn thành</th><th className="th text-right">Đã đặt</th>
                <th className="th text-right">Đã hủy</th><th className="th text-right">Hoa hồng tại CN</th><th className="th text-right">Điểm đánh giá</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((p) => (
                <tr key={p.maPT} className="hover:bg-gold-wash/40">
                  <td className="td font-semibold text-ink">{p.hoTen}<div className="text-xs font-normal text-muted num">#{p.maPT} · {p.sdt}</div></td>
                  <td className="td text-right font-extrabold text-ink num">{p.soBuoiHoanThanh}</td>
                  <td className="td text-right num">{p.soBuoiDaDat}</td>
                  <td className="td text-right text-muted num">{p.soBuoiHuy}</td>
                  <td className="td text-right font-semibold text-gold-deep num">{fmtMoney(p.tongHoaHong)}</td>
                  <td className="td text-right num">
                    {p.diemDanhGia !== null ? (
                      <span className="rounded-full bg-gold-wash px-2.5 py-0.5 text-xs font-bold text-gold-deep">★ {p.diemDanhGia}/5 ({p.soLuotDanhGia})</span>
                    ) : <span className="text-xs text-muted">Chưa có</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && data?.length === 0 && <Empty>Chưa có dữ liệu HLV tại chi nhánh trong tháng này.</Empty>}
      </section>
    </div>
  );
}
