"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import type { BangLuongRow, Me } from "@/lib/types";
import { fmtMoney, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, PageHead } from "@/components/ui";

export default function PtPayrollPage() {
  const [curY, curM] = todayLocal().split("-").map(Number);
  const [thang, setThang] = useState(curM);
  const [nam, setNam] = useState(curY);
  const { data: me } = useApi<Me>("/api/auth/toi");
  const { data, loading, error } = useApi<{ rows: BangLuongRow[] }>(`/api/nhan-su/tinh-luong?thang=${thang}&nam=${nam}`);
  const row = data?.rows[0];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHead
        title={`Lương & Hoa hồng của ${me?.hoTen ?? "tôi"}`}
        sub="Tính đúng theo chi nhánh công tác (LICH_SU_CONG_TAC) và chính sách hoa hồng hiệu lực tại ngày tập (HOA_HONG_PT)."
        right={
          <div className="flex items-end gap-2">
            <div><Label htmlFor="pt-m">Tháng</Label><select id="pt-m" className="field w-24 num !py-1.5" value={thang} onChange={(e) => setThang(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>T{m}</option>)}</select></div>
            <div><Label htmlFor="pt-y">Năm</Label><input id="pt-y" type="number" className="field w-24 num !py-1.5" value={nam} onChange={(e) => setNam(Number(e.target.value))} /></div>
          </div>
        }
      />

      {error && <Alert kind="err">{error}</Alert>}
      {!loading && !row && <section className="panel"><Empty>Chưa có phiếu lương cho tháng {thang}/{nam}.</Empty></section>}
      {row && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="panel border-t-[3px] border-t-gold-bright p-5"><div className="text-xs text-muted">Lương cơ bản</div><div className="mt-1 text-2xl font-extrabold text-ink num">{fmtMoney(row.luongCoBan)}</div></div>
            <div className="panel border-t-[3px] border-t-gold-bright p-5"><div className="text-xs text-muted">Tổng hoa hồng PT</div><div className="mt-1 text-2xl font-extrabold text-gold-deep num">{fmtMoney(row.tongHoaHong)}</div></div>
            <div className="panel bg-ink p-5 text-white"><div className="text-xs text-white/65">Tổng thực lãnh</div><div className="mt-1 text-2xl font-black text-gold-bright num">{fmtMoney(row.tongThucLanh)}</div></div>
          </div>

          <section className="panel overflow-hidden">
            <div className="border-b border-line px-5 py-3 text-sm font-bold text-ink">Chi tiết hoa hồng tách theo chi nhánh &amp; chính sách</div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm">
                <thead><tr><th className="th">Chi nhánh</th><th className="th">Chính sách</th><th className="th text-right">Số buổi</th><th className="th text-right">Đơn giá / buổi</th><th className="th text-right">Thành tiền</th></tr></thead>
                <tbody>
                  {row.chiTietHoaHong.map((c, idx) => (
                    <tr key={idx} className="hover:bg-gold-wash/40">
                      <td className="td font-semibold text-ink">{c.tenCN}</td>
                      <td className="td text-xs text-muted">CS #{c.maChinhSach}</td>
                      <td className="td text-right num">{c.soBuoi}</td>
                      <td className="td text-right num">{fmtMoney(c.donGia)}</td>
                      <td className="td text-right font-bold text-gold-deep num">{fmtMoney(c.thanhTien)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {row.chiTietHoaHong.length === 0 && <Empty>Chưa phát sinh hoa hồng PT trong tháng {thang}/{nam}.</Empty>}
          </section>
        </>
      )}
    </div>
  );
}
