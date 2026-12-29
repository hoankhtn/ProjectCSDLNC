"use client";
import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { DichVuChiNhanh, GoiDichVu } from "@/lib/types";
import { DICH_VU_YEU_CAU, GOI_TRANG_THAI, fmtMoney } from "@/lib/util";
import { Alert, Empty, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

const LOAI = Object.keys(DICH_VU_YEU_CAU);

export default function BranchPackagesPage() {
  const toast = useToast();
  const { user, maCN, tenCN } = useBranch();
  const canToggle = user.vaiTro === "BanGiamDoc" || user.vaiTro === "QuanLyCN";
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [loai, setLoai] = useState("");
  const [onlyAvail, setOnlyAvail] = useState(false);

  const qs = new URLSearchParams({ maCN: String(maCN), ...(dq ? { q: dq } : {}), ...(loai ? { loai } : {}) });
  const { data: goi, loading, error, reload } = useApi<GoiDichVu[]>(`/api/goi?${qs}`);
  const { data: dv, reload: reloadDv } = useApi<DichVuChiNhanh[]>(`/api/chi-nhanh/${maCN}/dich-vu`);

  const rows = (goi ?? []).filter((g) => !onlyAvail || g.banTaiChiNhanh);

  async function toggleDv(d: DichVuChiNhanh) {
    if (!canToggle) return;
    try {
      await api(`/api/chi-nhanh/${maCN}/dich-vu`, { method: "POST", json: { maDV: d.maDV, bat: !d.coTaiChiNhanh } });
      reloadDv(); reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar />
      <PageHead title="Gói dịch vụ & Tiện ích tại chi nhánh" sub={`Danh mục dịch vụ cung cấp và các gói đủ điều kiện bán tại ${tenCN}.`} />

      <section className="panel p-5">
        <h2 className="text-sm font-bold text-ink">Dịch vụ cung cấp tại {tenCN}</h2>
        <p className="mb-3 mt-0.5 text-xs text-muted">{canToggle ? "Bấm để bật/tắt dịch vụ (tự động cập nhật gói bán được)." : "Chỉ Quản lý chi nhánh hoặc Ban giám đốc mới được bật/tắt dịch vụ."}</p>
        <div className="flex flex-wrap gap-1.5">
          {dv?.map((d) => (
            <button key={d.maDV} type="button" disabled={!canToggle} aria-pressed={d.coTaiChiNhanh} onClick={() => toggleDv(d)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                d.coTaiChiNhanh ? "border-gold-deep bg-gold-bright text-ink" : "border-line bg-paper text-muted line-through"
              } disabled:cursor-default`}>
              {d.tenDV === "Huan luyen vien ca nhan" ? "PT cá nhân" : d.tenDV}
            </button>
          ))}
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <input className="field max-w-60" placeholder="Tìm tên gói…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="field w-40" value={loai} onChange={(e) => setLoai(e.target.value)}>
            <option value="">Mọi loại gói</option>{LOAI.map((l) => <option key={l}>{l}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#c9a227]" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} />
            Chỉ gói bán được tại chi nhánh
          </label>
        </div>
        {error && <div className="p-4"><Alert kind="err">{error}</Alert></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-sm">
            <thead>
              <tr><th className="th">Gói</th><th className="th">Loại</th><th className="th text-right">Thời hạn</th><th className="th text-right">Buổi PT</th><th className="th text-right">Giá</th><th className="th">Tại chi nhánh</th><th className="th text-right">Đã bán / hiệu lực</th></tr>
            </thead>
            <tbody>
              {rows.map((g) => (
                <tr key={g.maGoi} className="hover:bg-gold-wash/40">
                  <td className="td font-semibold text-ink">{g.tenGoi}<div className="text-xs font-normal text-muted num">#{g.maGoi}</div></td>
                  <td className="td text-xs">{g.loaiGoi}</td>
                  <td className="td text-right num">{g.thoiHanThang} tháng</td>
                  <td className="td text-right num">{g.soBuoiPT}</td>
                  <td className="td text-right font-semibold num">{fmtMoney(g.giaTien)}</td>
                  <td className="td">
                    {g.trangThai !== GOI_TRANG_THAI.dangBan ? (
                      <span className="rounded-full border border-line bg-[#f1efe8] px-2.5 py-0.5 text-xs font-semibold text-muted">Ngừng kinh doanh</span>
                    ) : g.banTaiChiNhanh ? (
                      <span className="rounded-full border border-good/30 bg-good-wash px-2.5 py-0.5 text-xs font-semibold text-good">Đang bán</span>
                    ) : (
                      <span className="rounded-full border border-danger/30 bg-danger-wash px-2.5 py-0.5 text-xs font-semibold text-danger">Thiếu {g.thieuDichVu.join(", ")}</span>
                    )}
                  </td>
                  <td className="td text-right num">{g.daBanTaiCN} / <b>{g.dangHieuLucTaiCN}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && rows.length === 0 && <Empty>Không có gói nào khớp bộ lọc.</Empty>}
      </section>
    </div>
  );
}
