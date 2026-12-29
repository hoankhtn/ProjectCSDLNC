"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { BanChayBaoCao } from "@/lib/types";
import { fmtMoney, periodRange, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, PageHead } from "@/components/ui";

export default function BanChayPage() {
  const { maCN, tenCN } = useBranch();
  const def = periodRange("thang", todayLocal());
  const [tu, setTu] = useState(def.tu);
  const [den, setDen] = useState(def.den);

  const { data, loading, error } = useApi<BanChayBaoCao>(`/api/ban-chay?maCN=${maCN}&tu=${tu}&den=${den}`);
  const maxGoi = Math.max(1, ...(data?.goi.map((g) => g.doanhThu) ?? [1]));
  const maxSp = Math.max(1, ...(data?.sanPham.map((s) => s.doanhThu) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar />
      <PageHead
        title="Gói tập & Sản phẩm bán chạy nhất"
        sub={`Thống kê doanh thu và số lượng bán tại ${tenCN}.`}
        right={
          <div className="flex flex-wrap items-end gap-2">
            <div><Label htmlFor="bc-tu">Từ ngày</Label><input id="bc-tu" type="date" className="field !py-1.5 text-xs" value={tu} onChange={(e) => setTu(e.target.value)} /></div>
            <div><Label htmlFor="bc-den">Đến ngày</Label><input id="bc-den" type="date" className="field !py-1.5 text-xs" value={den} onChange={(e) => setDen(e.target.value)} /></div>
          </div>
        }
      />
      {error && <Alert kind="err">{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="mb-4 text-base font-extrabold text-ink">Top gói tập / dịch vụ</h2>
          {loading && !data && <Empty>Đang tải…</Empty>}
          <div className="space-y-3">
            {data?.goi.map((g, i) => (
              <div key={g.ma} className="space-y-1">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-semibold text-ink"><span className="mr-2 text-xs text-muted num">#{i + 1}</span>{g.ten}</span>
                  <span className="shrink-0 font-bold num">{fmtMoney(g.doanhThu)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded bg-wash">
                    <div className={`h-full rounded ${i === 0 ? "bg-ink" : "bg-gold-bright"}`} style={{ width: `${Math.max(3, (g.doanhThu / maxGoi) * 100)}%` }} />
                  </div>
                  <span className="w-16 text-right text-xs text-muted num">{g.soLuong} gói</span>
                </div>
              </div>
            ))}
          </div>
          {data?.goi.length === 0 && <Empty>Chưa bán gói nào trong khoảng thời gian này.</Empty>}
        </section>

        <section className="panel p-5">
          <h2 className="mb-4 text-base font-extrabold text-ink">Top thực phẩm bổ sung &amp; phụ kiện</h2>
          {data && !data.hoTroSanPhamHoaDon && (
            <Alert kind="info">Chạy script <code>data/03_NangCap_VaiTro_DoiSoat.sql</code> để kích hoạt bảng CHI_TIET_HOA_DON_SP trên SQL Server.</Alert>
          )}
          <div className="space-y-3">
            {data?.sanPham.map((p, i) => (
              <div key={p.ma} className="space-y-1">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-semibold text-ink"><span className="mr-2 text-xs text-muted num">#{i + 1}</span>{p.ten}</span>
                  <span className="shrink-0 font-bold num">{fmtMoney(p.doanhThu)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded bg-wash">
                    <div className={`h-full rounded ${i === 0 ? "bg-ink" : "bg-gold-bright"}`} style={{ width: `${Math.max(3, (p.doanhThu / maxSp) * 100)}%` }} />
                  </div>
                  <span className="w-16 text-right text-xs text-muted num">{p.soLuong} SP</span>
                </div>
              </div>
            ))}
          </div>
          {data?.hoTroSanPhamHoaDon && data.sanPham.length === 0 && <Empty>Chưa bán sản phẩm nào trong khoảng thời gian này.</Empty>}
        </section>
      </div>
    </div>
  );
}
