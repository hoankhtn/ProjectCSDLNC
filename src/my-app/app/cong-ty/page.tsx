"use client";
import Link from "next/link";
import { useState } from "react";
import { useApi } from "@/lib/client";
import type { DoanhThuCongTyBaoCao, KyDoanhThu, TongQuan } from "@/lib/types";
import { fmtCompactMoney, fmtDate, fmtMoney, todayLocal } from "@/lib/util";
import { Alert, Empty, PageHead } from "@/components/ui";

const KY_LIST: [KyDoanhThu, string][] = [["ngay", "Ngày"], ["thang", "Tháng"], ["quy", "Quý"], ["nam", "Năm"]];

export default function CongTyHome() {
  const [ky, setKy] = useState<KyDoanhThu>("thang");
  const [ngay, setNgay] = useState(todayLocal());
  const { data: tq } = useApi<TongQuan>(`/api/tong-quan?ngay=${ngay}`);
  const { data: dt, loading, error } = useApi<DoanhThuCongTyBaoCao>(`/api/doanh-thu?cap=cong-ty&ky=${ky}&ngay=${ngay}`);

  const maxDt = Math.max(1, ...(dt?.chiNhanh.map((c) => c.doanhThu) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead
        title="Tổng quan toàn hệ thống"
        sub="Cấp Công ty / Ban giám đốc — Doanh thu toàn chuỗi 12 chi nhánh từ bảng tổng hợp TH_DOANH_THU_NGAY và đối chiếu hiệu suất giữa các cơ sở."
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel bg-ink p-5 text-white">
          <div className="text-xs text-white/65">Tổng doanh thu kỳ</div>
          <div className="mt-2 text-2xl font-black text-gold-bright num">{dt ? fmtCompactMoney(dt.tongDoanhThu) : "—"}</div>
          <div className="mt-1 text-xs text-white/65 num">{dt ? `${fmtDate(dt.tu)} – ${fmtDate(dt.den)}` : ""}</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="text-xs text-muted">Số hóa đơn / Chi nhánh</div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">{dt ? `${dt.tongHoaDon} / ${tq?.chiNhanh ?? 12}` : "—"}</div>
          <div className="mt-1 text-xs text-muted num">{dt ? `Đọc TH_DOANH_THU_NGAY: ${dt.elapsedMs} ms` : ""}</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="text-xs text-muted">Lượt check-in trong kỳ</div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">{dt?.tongCheckIn ?? "—"}</div>
          <div className="mt-1 text-xs text-muted num">Hôm nay: {tq?.luotCheckInHomNay ?? "—"} lượt</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="text-xs text-muted">Hội viên còn gói / Sắp hết 7N</div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">{tq ? `${tq.hoiVienConGoi} / ${tq.sapHetHan7Ngay}` : "—"}</div>
          <div className="mt-1 text-xs text-muted">Lịch PT sắp tới: {tq?.lichSapToi ?? "—"}</div>
        </div>
      </div>

      {/* So sanh doanh thu giua 12 chi nhanh */}
      <section className="panel p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-ink">So sánh doanh thu giữa các chi nhánh</h2>
            <p className="text-xs text-muted">Sắp xếp giảm dần theo doanh thu · Bấm vào tên chi nhánh để mở cổng Cấp Chi nhánh.</p>
          </div>
          {dt && <span className="rounded bg-good-wash px-2.5 py-0.5 text-xs font-semibold text-good num">Vấn đề 3 · {dt.elapsedMs} ms</span>}
        </div>
        {loading && !dt && <Empty>Đang tải dữ liệu…</Empty>}
        {dt && (
          <div className="space-y-2.5">
            {dt.chiNhanh.map((c, idx) => (
              <div key={c.maCN} className="grid items-center gap-3 sm:grid-cols-[14rem_1fr_8rem_5rem]">
                <Link href={`/chi-nhanh?maCN=${c.maCN}`} className="truncate text-sm font-semibold text-ink hover:text-gold-deep hover:underline">
                  <span className="mr-2 inline-block w-5 text-xs text-muted num">#{idx + 1}</span>
                  {c.tenCN.replace("FitLife Hub - ", "")}
                </Link>
                <div className="h-5 overflow-hidden rounded bg-wash">
                  <div
                    className={`h-full rounded transition-all ${idx === 0 ? "bg-ink" : "bg-gold-bright"}`}
                    style={{ width: `${Math.max(2, (c.doanhThu / maxDt) * 100)}%` }}
                  />
                </div>
                <div className="text-right text-sm font-bold text-ink num">{fmtMoney(c.doanhThu)}</div>
                <div className="text-right text-xs text-muted num">{c.tyTrong}%</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bang chi tiet + loi tat giai quyet 5 van de */}
      <section className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr>
                <th className="th">Chi nhánh</th>
                <th className="th text-right">Số hóa đơn</th>
                <th className="th text-right">Doanh thu</th>
                <th className="th text-right">Tỷ trọng</th>
                <th className="th text-right">Lượt check-in</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody>
              {dt?.chiNhanh.map((c) => (
                <tr key={c.maCN} className="hover:bg-gold-wash/40">
                  <td className="td font-semibold text-ink">{c.tenCN}</td>
                  <td className="td text-right num">{c.soHoaDon}</td>
                  <td className="td text-right font-semibold num">{fmtMoney(c.doanhThu)}</td>
                  <td className="td text-right text-muted num">{c.tyTrong}%</td>
                  <td className="td text-right num">{c.luotCheckIn}</td>
                  <td className="td text-right">
                    <Link href={`/chi-nhanh?maCN=${c.maCN}`} className="btn btn-line !px-3 !py-1 !text-xs">Vào chi nhánh →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["P1 · Check-in < 50ms", "/chi-nhanh/check-in", "Xác thực qua sp_CheckIn_HoiVien + Filtered Covering Index."],
          ["P2 · Chống Overbooking", "/chi-nhanh/dat-lich", "3 lớp: sp_getapplock + Unique Index + Trigger + test đồng thời."],
          ["P3 · Log & Báo cáo nhanh", "/chi-nhanh/doanh-thu", "Partition CHECK_IN theo tháng + bảng tổng hợp TH_DOANH_THU_NGAY."],
          ["P4 · Loyalty & Đối soát", "/cong-ty/phan-tich", "Cập nhật gia tăng 1đ = 100.000đ + sp_DoiSoatDem + Top gói 6 tháng."],
          ["P5 · Điều chuyển & Hoa hồng", "/cong-ty/nhan-su", "LICH_SU_CONG_TAC + sp_TinhLuongThang + đối chiếu NS1e."],
          ["Phân quyền ERD 6 vai trò", "/cong-ty/tai-khoan", "BanGiamDoc, QuanLyCN, LeTan, BanHang, PT, HoiVien."],
        ].map(([t, href, d]) => (
          <Link key={t} href={href} className="panel p-4 transition-colors hover:border-gold hover:bg-gold-wash/40">
            <div className="font-bold text-ink">{t}</div>
            <p className="mt-1 text-xs text-muted">{d}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
