"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { LichHen, LichSuKetQua } from "@/lib/types";
import { fmtDate } from "@/lib/util";
import { Alert, Empty, Label, Modal, Pager, StatusBadge } from "./ui";
import { useToast } from "./ToastProvider";

/** Lich su buoi tap cua CHINH nguoi dang dang nhap (server tu lay danh tinh tu phien, khong nhan tu client). */
export default function HistoryList({ who, canCancel, memberId }: { who: "hoiVien" | "pt" | "leTan"; canCancel: boolean; memberId?: string }) {
  const toast = useToast();
  const [tt, setTt] = useState("");
  const [tu, setTu] = useState("");
  const [den, setDen] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<LichHen | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const qs = new URLSearchParams({ page: String(page) });
  if (who === "leTan" && memberId) qs.set("maHV", memberId);
  if (tt) qs.set("trangThai", tt);
  if (tu) qs.set("tu", tu);
  if (den) qs.set("den", den);
  const { data, loading, error, reload } = useApi<LichSuKetQua>(`/api/lich-hen?${qs}`);

  async function confirmCancel() {
    if (!target) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/lich-hen/${target.maLH}/huy`, { method: "POST" });
      toast("ok", "Đã hủy lịch hẹn.");
      setTarget(null);
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel grid gap-4 p-5 sm:grid-cols-3">
        <div>
          <Label htmlFor="tt">Trạng thái</Label>
          <select id="tt" className="field" value={tt} onChange={(e) => { setTt(e.target.value); setPage(1); }}>
            <option value="">Tất cả</option><option value="DaDat">Đã đặt</option><option value="DaHoanThanh">Đã hoàn thành</option><option value="DaHuy">Đã hủy</option>
          </select>
        </div>
        <div><Label htmlFor="tu">Từ ngày</Label><input id="tu" type="date" className="field" value={tu} onChange={(e) => { setTu(e.target.value); setPage(1); }} /></div>
        <div><Label htmlFor="den">Đến ngày</Label><input id="den" type="date" className="field" value={den} onChange={(e) => { setDen(e.target.value); setPage(1); }} /></div>
      </section>

      {error && <Alert kind="err">{error}</Alert>}
      {data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[["Đã đặt", data.tong.daDat], ["Đã hoàn thành", data.tong.daHoanThanh], ["Đã hủy", data.tong.daHuy]].map(([l, v]) => (
              <div key={l as string} className="panel border-t-[3px] border-t-gold-bright p-4">
                <div className="text-2xl font-extrabold text-ink num">{v}</div>
                <div className="mt-1 text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>
          <section className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Ngày</th><th className="th">Giờ</th><th className="th">{who === "hoiVien" ? "Huấn luyện viên" : "Hội viên"}</th>
                    <th className="th">Chi nhánh</th><th className="th">Trạng thái</th>{canCancel && <th className="th" />}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.maLH} className="hover:bg-gold-wash/40">
                      <td className="td font-semibold num">{fmtDate(r.ngay)}</td>
                      <td className="td num">{r.gioBatDau}–{r.gioKetThuc}</td>
                      <td className="td">{who === "hoiVien" ? r.tenPT : r.tenHV}</td>
                      <td className="td text-muted">{r.tenCN}</td>
                      <td className="td"><StatusBadge s={r.trangThai} /></td>
                      {canCancel && (
                        <td className="td text-right">
                          {r.coTheHuy && <button className="btn btn-danger !px-3 !py-1" onClick={() => { setTarget(r); setErr(null); }}>Hủy lịch</button>}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.rows.length === 0 && <Empty>Chưa có buổi tập nào khớp bộ lọc.</Empty>}
            <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} />
          </section>
        </>
      )}
      {loading && !data && <section className="panel"><Empty>Đang tải…</Empty></section>}

      {target && (
        <Modal title="Hủy lịch hẹn PT?" onClose={() => setTarget(null)}>
          <p className="text-sm">
            Buổi tập <b className="num">{fmtDate(target.ngay)} {target.gioBatDau}–{target.gioKetThuc}</b> với <b>{target.tenPT}</b> tại {target.tenCN} sẽ bị hủy và khung giờ được giải phóng cho người khác.
          </p>
          {err && <div className="mt-4"><Alert kind="err">{err}</Alert></div>}
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn btn-line" onClick={() => setTarget(null)}>Giữ lịch</button>
            <button className="btn btn-ink" disabled={busy} onClick={confirmCancel}>{busy ? "Đang hủy…" : "Xác nhận hủy"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
