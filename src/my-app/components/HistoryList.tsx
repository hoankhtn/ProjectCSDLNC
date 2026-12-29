"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { LichHen, LichSuKetQua } from "@/lib/types";
import { fmtDate } from "@/lib/util";
import { Alert, Empty, Label, Modal, Pager, StatusBadge } from "./ui";
import { useToast } from "./toast";

export default function HistoryList({ who, canCancel, canRate = false, canComplete = false }: {
  who: "hoiVien" | "pt"; canCancel: boolean; canRate?: boolean; canComplete?: boolean;
}) {
  const toast = useToast();
  const [tt, setTt] = useState("");
  const [tu, setTu] = useState("");
  const [den, setDen] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<LichHen | null>(null);
  const [rateTarget, setRateTarget] = useState<LichHen | null>(null);
  const [soSao, setSoSao] = useState(5);
  const [nhanXet, setNhanXet] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const qs = new URLSearchParams({ page: String(page) });
  if (tt) qs.set("trangThai", tt);
  if (tu) qs.set("tu", tu);
  if (den) qs.set("den", den);
  const { data, loading, error, reload } = useApi<LichSuKetQua>(`/api/lich-hen?${qs}`);

  async function confirmCancel() {
    if (!target) return;
    setBusy(true); setErr(null);
    try {
      await api(`/api/lich-hen/${target.maLH}/huy`, { method: "POST" });
      toast("ok", "Đã hủy lịch hẹn.");
      setTarget(null); reload();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  async function markComplete(r: LichHen) {
    try {
      await api(`/api/lich-hen/${r.maLH}/hoan-thanh`, { method: "POST" });
      toast("ok", "Đã xác nhận hoàn thành buổi tập.");
      reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  async function submitRate() {
    if (!rateTarget) return;
    setBusy(true); setErr(null);
    try {
      await api(`/api/lich-hen/${rateTarget.maLH}/danh-gia`, { method: "POST", json: { soSao, nhanXet } });
      toast("ok", `Đã gửi đánh giá ${soSao} sao cho ${rateTarget.tenPT}.`);
      setRateTarget(null); setNhanXet(""); reload();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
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
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Ngày</th><th className="th">Giờ</th><th className="th">{who === "hoiVien" ? "Huấn luyện viên" : "Hội viên"}</th>
                    <th className="th">Chi nhánh</th><th className="th">Trạng thái</th><th className="th">Đánh giá</th>{(canCancel || canComplete || canRate) && <th className="th" />}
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
                      <td className="td text-xs num">{r.soSao ? <span className="font-bold text-gold-deep">★ {r.soSao}/5</span> : <span className="text-muted">—</span>}</td>
                      {(canCancel || canComplete || canRate) && (
                        <td className="td whitespace-nowrap text-right">
                          {canComplete && r.trangThai === "DaDat" && (
                            <button className="btn btn-line !mr-1 !px-3 !py-1 !text-xs" onClick={() => markComplete(r)}>Hoàn thành</button>
                          )}
                          {canRate && r.trangThai === "DaHoanThanh" && (
                            <button className="btn btn-gold !mr-1 !px-3 !py-1 !text-xs" onClick={() => { setRateTarget(r); setSoSao(r.soSao ?? 5); setErr(null); }}>
                              {r.daDanhGia ? "Sửa đánh giá" : "Đánh giá"}
                            </button>
                          )}
                          {canCancel && r.coTheHuy && (
                            <button className="btn btn-danger !px-3 !py-1 !text-xs" onClick={() => { setTarget(r); setErr(null); }}>Hủy lịch</button>
                          )}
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
          <p className="text-sm">Buổi tập <b className="num">{fmtDate(target.ngay)} {target.gioBatDau}–{target.gioKetThuc}</b> với <b>{target.tenPT}</b> tại {target.tenCN} sẽ bị hủy.</p>
          {err && <div className="mt-4"><Alert kind="err">{err}</Alert></div>}
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn btn-line" onClick={() => setTarget(null)}>Giữ lịch</button>
            <button className="btn btn-ink" disabled={busy} onClick={confirmCancel}>{busy ? "Đang hủy…" : "Xác nhận hủy"}</button>
          </div>
        </Modal>
      )}

      {rateTarget && (
        <Modal title={`Đánh giá buổi tập với ${rateTarget.tenPT}`} onClose={() => setRateTarget(null)}>
          <div className="space-y-4">
            <p className="text-xs text-muted num">Buổi tập ngày {fmtDate(rateTarget.ngay)} ({rateTarget.gioBatDau}–{rateTarget.gioKetThuc}) tại {rateTarget.tenCN}.</p>
            <div>
              <Label>Mức độ hài lòng</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" onClick={() => setSoSao(s)}
                    className={`rounded-md border px-3 py-1.5 text-sm font-bold ${soSao >= s ? "border-gold-deep bg-gold-bright text-ink" : "border-line bg-paper text-muted"}`}>
                    ★ {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="dg-nx">Nhận xét (tùy chọn)</Label>
              <textarea id="dg-nx" rows={3} className="field" value={nhanXet} onChange={(e) => setNhanXet(e.target.value)} placeholder="Chia sẻ cảm nhận về buổi tập…" />
            </div>
            {err && <Alert kind="err">{err}</Alert>}
            <div className="flex justify-end gap-2">
              <button className="btn btn-line" onClick={() => setRateTarget(null)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy} onClick={submitRate}>{busy ? "Đang gửi…" : "Gửi đánh giá"}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
