"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { DoanhThuChiNhanhBaoCao, KyDoanhThu } from "@/lib/types";
import { fmtDate, fmtMoney, todayLocal } from "@/lib/util";
import { Alert, Empty, PageHead } from "@/components/ui";

const KY_LIST: [KyDoanhThu, string][] = [["ngay", "Ngày"], ["thang", "Tháng"], ["quy", "Quý"], ["nam", "Năm"]];

export default function DoanhThuChiNhanhPage() {
  const { maCN, tenCN } = useBranch();
  const [ky, setKy] = useState<KyDoanhThu>("thang");
  const [ngay, setNgay] = useState(todayLocal());
  const [doiSoat, setDoiSoat] = useState(true);

  const qs = new URLSearchParams({ cap: "chi-nhanh", maCN: String(maCN), ky, ngay, doiSoat: doiSoat ? "1" : "0" });
  const { data, loading, error } = useApi<DoanhThuChiNhanhBaoCao>(`/api/doanh-thu?${qs}`);

  const maxVal = Math.max(1, ...(data?.series.map((s) => s.doanhThu) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar extra={<span className="text-xs font-semibold text-gold-deep">Vấn đề 3: Bảng tổng hợp TH_DOANH_THU_NGAY</span>} />
      <PageHead
        title="Doanh thu chi nhánh"
        sub={`Theo dõi doanh thu ${tenCN} theo ngày / tháng / quý / năm và đối soát trực tiếp với bảng gốc HOA_DON.`}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-line bg-paper p-0.5">
              {KY_LIST.map(([k, l]) => (
                <button key={k} onClick={() => setKy(k)}
                  className={`rounded px-3 py-1 text-xs font-semibold ${ky === k ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>{l}</button>
              ))}
            </div>
            <input type="date" aria-label="Ngày tham chiếu" className="field !w-auto !py-1.5 text-xs" value={ngay} onChange={(e) => setNgay(e.target.value || todayLocal())} />
          </div>
        }
      />

      {error && <Alert kind="err">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel bg-ink p-5 text-white">
          <div className="text-xs text-white/65">Tổng doanh thu kỳ</div>
          <div className="mt-2 text-2xl font-black text-gold-bright num">{data ? fmtMoney(data.tongDoanhThu) : "—"}</div>
          <div className="mt-1 text-xs text-white/65 num">{data ? `${fmtDate(data.tu)} – ${fmtDate(data.den)}` : ""}</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="text-xs text-muted">Số hóa đơn</div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">{data?.tongHoaDon ?? "—"}</div>
          <div className="mt-1 text-xs text-good font-semibold num">TH_DOANH_THU_NGAY: {data?.elapsedMs ?? "—"} ms</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">Đối soát HOA_DON</span>
            <label className="flex items-center gap-1 text-[11px] text-muted">
              <input type="checkbox" checked={doiSoat} onChange={(e) => setDoiSoat(e.target.checked)} /> Bật
            </label>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">
            {data?.doiSoatHoaDon ? (data.doiSoatHoaDon.khop ? "✓ Khớp 100%" : "⚠ Lệch") : "—"}
          </div>
          <div className="mt-1 text-xs text-muted num">
            {data?.doiSoatHoaDon ? `Quét HOA_DON: ${data.doiSoatHoaDon.elapsedMs} ms (${data.doiSoatHoaDon.tongHoaDon} HĐ)` : "Đang tắt đối soát"}
          </div>
        </div>
      </div>

      <section className="panel p-5">
        <h2 className="mb-4 text-base font-extrabold text-ink">Chi tiết doanh thu theo {ky === "nam" || ky === "quy" ? "tháng" : "ngày"}</h2>
        {loading && !data && <Empty>Đang tải…</Empty>}
        <div className="space-y-2.5">
          {data?.series.map((s) => (
            <div key={s.nhan} className="grid items-center gap-3 sm:grid-cols-[5rem_1fr_9rem_5rem]">
              <span className="text-xs font-bold text-ink num">{s.nhan}</span>
              <div className="h-5 overflow-hidden rounded bg-wash">
                <div className="h-full rounded bg-gold-bright" style={{ width: `${Math.max(2, (s.doanhThu / maxVal) * 100)}%` }} />
              </div>
              <span className="text-right text-sm font-bold num">{fmtMoney(s.doanhThu)}</span>
              <span className="text-right text-xs text-muted num">{s.soHoaDon} HĐ</span>
            </div>
          ))}
        </div>
        {data && data.series.length === 0 && <Empty>Chưa phát sinh doanh thu trong kỳ này.</Empty>}
      </section>
    </div>
  );
}
