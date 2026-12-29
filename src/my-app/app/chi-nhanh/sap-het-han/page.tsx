"use client";
import { useState } from "react";
import { useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { KhongQuayLaiRow, SapHetHanKetQua } from "@/lib/types";
import { fmtDate, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, PageHead } from "@/components/ui";

export default function SapHetHanBranchPage() {
  const { maCN, tenCN } = useBranch();
  const [tab, setTab] = useState<"sapHetHan" | "chuaQuayLai">("sapHetHan");
  const [ngay, setNgay] = useState(todayLocal());
  const [soNgay, setSoNgay] = useState(7);
  const [ngayVang, setNgayVang] = useState(30);

  const { data: shh, loading: l1, error: e1 } = useApi<SapHetHanKetQua>(
    tab === "sapHetHan" ? `/api/sap-het-han?kieu=sapHetHan&maCN=${maCN}&ngay=${ngay}&soNgay=${soNgay}` : null,
  );
  const { data: cql, loading: l2, error: e2 } = useApi<{ ngayThamChieu: string; soNgay: number; rows: KhongQuayLaiRow[] }>(
    tab === "chuaQuayLai" ? `/api/sap-het-han?kieu=chuaQuayLai&maCN=${maCN}&ngay=${ngay}&soNgay=${ngayVang}` : null,
  );

  function exportCsv() {
    if (!shh?.rows.length) return;
    const header = ["MaHV", "HoTen", "SDT", "Email", "Hang", "Goi", "NgayHetHan", "ConLaiNgay", "DaGiaHan"];
    const lines = [header.join(","), ...shh.rows.map((r) => [r.maHV, `"${r.hoTen}"`, r.sdt ?? "", r.email ?? "", r.tenHang ?? "", `"${r.tenGoi}"`, r.ngayHetHan, r.conLaiNgay, r.daGiaHan ? "Co" : "Chua"].join(","))];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sap-het-han-cn${maCN}-${ngay}.csv`;
    a.click();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar extra={<span className="text-xs font-semibold text-gold-deep">Vấn đề 2 (KB8): Filtered Covering Index</span>} />
      <PageHead
        title="Hội viên sắp hết hạn & Lâu ngày chưa quay lại"
        sub={`Chăm sóc giữ chân hội viên tại ${tenCN}.`}
        right={tab === "sapHetHan" && <button className="btn btn-line" disabled={!shh?.rows.length} onClick={exportCsv}>Xuất CSV</button>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-line bg-paper p-0.5">
          <button onClick={() => setTab("sapHetHan")} className={`rounded px-4 py-1.5 text-sm font-semibold ${tab === "sapHetHan" ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>Gói sắp hết hạn</button>
          <button onClick={() => setTab("chuaQuayLai")} className={`rounded px-4 py-1.5 text-sm font-semibold ${tab === "chuaQuayLai" ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>Lâu ngày chưa quay lại</button>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div><Label htmlFor="sh-n">Ngày mốc</Label><input id="sh-n" type="date" className="field !py-1.5 text-xs" value={ngay} onChange={(e) => setNgay(e.target.value || todayLocal())} /></div>
          {tab === "sapHetHan" ? (
            <div><Label htmlFor="sh-d">Số ngày tới</Label><select id="sh-d" className="field !py-1.5 text-xs" value={soNgay} onChange={(e) => setSoNgay(Number(e.target.value))}>{[7, 14, 30, 60].map((d) => <option key={d} value={d}>{d} ngày</option>)}</select></div>
          ) : (
            <div><Label htmlFor="sh-v">Vắng mặt tối thiểu</Label><select id="sh-v" className="field !py-1.5 text-xs" value={ngayVang} onChange={(e) => setNgayVang(Number(e.target.value))}>{[14, 30, 45, 60].map((d) => <option key={d} value={d}>{d} ngày</option>)}</select></div>
          )}
        </div>
      </div>

      {tab === "sapHetHan" ? (
        <section className="panel overflow-hidden">
          {e1 && <div className="p-4"><Alert kind="err">{e1}</Alert></div>}
          <div className="flex items-center justify-between border-b border-line px-5 py-3 text-xs text-muted">
            <span>Tìm thấy <b className="text-ink">{shh?.rows.length ?? 0}</b> gói sắp hết hạn.</span>
            {shh && <span className="rounded bg-good-wash px-2 py-0.5 font-semibold text-good num">Index Seek: {shh.elapsedMs} ms</span>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead><tr><th className="th">Hội viên</th><th className="th">Hạng</th><th className="th">Gói</th><th className="th">Hết hạn</th><th className="th text-right">Còn lại</th><th className="th text-right">PT còn</th><th className="th">Gia hạn</th></tr></thead>
              <tbody>
                {shh?.rows.map((r) => (
                  <tr key={r.maHVGoi} className="hover:bg-gold-wash/40">
                    <td className="td font-semibold text-ink">{r.hoTen}<div className="text-xs font-normal text-muted num">#{r.maHV} · {r.sdt}</div></td>
                    <td className="td text-xs">{r.tenHang ?? "—"}</td>
                    <td className="td text-xs">{r.tenGoi}</td>
                    <td className="td num">{fmtDate(r.ngayHetHan)}</td>
                    <td className="td text-right font-bold text-danger num">{r.conLaiNgay} ngày</td>
                    <td className="td text-right num">{r.soBuoiPTConLai}</td>
                    <td className="td">{r.daGiaHan ? <span className="rounded-full bg-good-wash px-2 py-0.5 text-xs font-semibold text-good">Đã gia hạn</span> : <span className="rounded-full bg-gold-wash px-2 py-0.5 text-xs font-semibold text-gold-deep">Cần nhắc</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!l1 && shh?.rows.length === 0 && <Empty>Không có gói nào sắp hết hạn trong khoảng thời gian này.</Empty>}
        </section>
      ) : (
        <section className="panel overflow-hidden">
          {e2 && <div className="p-4"><Alert kind="err">{e2}</Alert></div>}
          <div className="border-b border-line px-5 py-3 text-xs text-muted">Tìm thấy <b className="text-ink">{cql?.rows.length ?? 0}</b> hội viên chưa check-in ≥ {ngayVang} ngày.</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-sm">
              <thead><tr><th className="th">Hội viên</th><th className="th">Liên hệ</th><th className="th">Hạng</th><th className="th">Check-in cuối</th><th className="th text-right">Số ngày vắng</th><th className="th">CN gần nhất</th></tr></thead>
              <tbody>
                {cql?.rows.map((r) => (
                  <tr key={r.maHV} className="hover:bg-gold-wash/40">
                    <td className="td font-semibold text-ink">{r.hoTen}<div className="text-xs font-normal text-muted num">#{r.maHV}</div></td>
                    <td className="td text-xs text-muted num">{r.sdt}<br />{r.email}</td>
                    <td className="td text-xs">{r.tenHang ?? "—"}</td>
                    <td className="td num">{r.lanCheckInCuoi ? fmtDate(r.lanCheckInCuoi) : <span className="text-muted">Chưa từng</span>}</td>
                    <td className="td text-right font-bold text-danger num">{r.soNgayVang !== null ? `${r.soNgayVang} ngày` : "—"}</td>
                    <td className="td text-xs text-muted">{r.tenCNGanNhat ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!l2 && cql?.rows.length === 0 && <Empty>Tất cả hội viên đều quay lại tập gần đây.</Empty>}
        </section>
      )}
    </div>
  );
}
