"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { HoiVien, LichHen, LichSuKetQua, PT } from "@/lib/types";
import { fmtDate } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead, Pager, Picker, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

function Content() {
  const toast = useToast();
  const sp = useSearchParams();
  const { maCN, tenCN } = useBranch();
  const [pickedMode, setMode] = useState<"cn" | "hv" | "pt" | null>(null);
  const [pickedHv, setHv] = useState<HoiVien | null>(null);
  const [pt, setPt] = useState<PT | null>(null);
  const [tt, setTt] = useState("");
  const [tu, setTu] = useState("");
  const [den, setDen] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<LichHen | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const initHv = sp.get("maHV");
  const { data: preset } = useApi<HoiVien[]>(initHv && !pickedHv ? `/api/hoi-vien?q=${initHv}` : null);
  const presetHv = preset?.find((h) => String(h.maHV) === initHv) ?? null;
  const hv = pickedHv ?? presetHv;
  const mode = pickedMode ?? (presetHv ? "hv" : "cn");

  const ready = mode === "cn" || (mode === "hv" && !!hv) || (mode === "pt" && !!pt);
  const qs = new URLSearchParams({ page: String(page), maCN: String(maCN) });
  if (mode === "hv" && hv) qs.set("maHV", String(hv.maHV));
  if (mode === "pt" && pt) qs.set("maPT", String(pt.maPT));
  if (tt) qs.set("trangThai", tt);
  if (tu) qs.set("tu", tu);
  if (den) qs.set("den", den);
  const { data, loading, error, reload } = useApi<LichSuKetQua>(ready ? `/api/lich-hen?${qs}` : null);

  async function confirmCancel() {
    if (!target) return;
    setBusy(true); setErr(null);
    try {
      await api(`/api/lich-hen/${target.maLH}/huy`, { method: "POST" });
      toast("ok", `Đã hủy lịch #${target.maLH}.`);
      setTarget(null); reload();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  async function markDone(r: LichHen) {
    try {
      await api(`/api/lich-hen/${r.maLH}/hoan-thanh`, { method: "POST" });
      toast("ok", `Đã đánh dấu hoàn thành lịch #${r.maLH}.`);
      reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <BranchBar />
      <PageHead title="Lịch sử tập luyện / Lịch hẹn PT" sub={`Tra cứu lịch tập PT tại ${tenCN} theo chi nhánh, hội viên hoặc huấn luyện viên.`} />

      <section className="panel p-5">
        <div className="mb-4 inline-flex rounded-md border border-line p-0.5" role="tablist">
          {([["cn", "Cả chi nhánh"], ["hv", "Theo hội viên"], ["pt", "Theo PT"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setPage(1); }}
              className={`rounded px-4 py-1.5 text-sm font-semibold ${mode === k ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          {mode === "hv" ? (
            <Picker<HoiVien> label="Hội viên" placeholder="Tên, SĐT hoặc mã HV" value={hv} onChange={(v) => { setHv(v); setPage(1); }}
              urlFor={(q) => `/api/hoi-vien?q=${encodeURIComponent(q)}`} getKey={(h) => h.maHV} primary={(h) => h.hoTen} secondary={(h) => `#${h.maHV}`} />
          ) : mode === "pt" ? (
            <Picker<PT> label="Huấn luyện viên" placeholder="Tên hoặc mã PT" value={pt} onChange={(v) => { setPt(v); setPage(1); }}
              urlFor={(q) => `/api/pt?maCN=${maCN}&q=${encodeURIComponent(q)}`} getKey={(p) => p.maPT} primary={(p) => p.hoTen} secondary={(p) => `#${p.maPT}`} />
          ) : (
            <div className="flex items-end pb-2 text-sm text-muted">Đang xem toàn bộ lịch hẹn tại <b className="ml-1 text-ink">{tenCN}</b>.</div>
          )}
          <div>
            <Label htmlFor="ls-tt">Trạng thái</Label>
            <select id="ls-tt" className="field" value={tt} onChange={(e) => { setTt(e.target.value); setPage(1); }}>
              <option value="">Tất cả</option><option value="DaDat">Đã đặt</option><option value="DaHoanThanh">Đã hoàn thành</option><option value="DaHuy">Đã hủy</option>
            </select>
          </div>
          <div><Label htmlFor="ls-tu">Từ ngày</Label><input id="ls-tu" type="date" className="field" value={tu} onChange={(e) => { setTu(e.target.value); setPage(1); }} /></div>
          <div><Label htmlFor="ls-den">Đến ngày</Label><input id="ls-den" type="date" className="field" value={den} onChange={(e) => { setDen(e.target.value); setPage(1); }} /></div>
        </div>
      </section>

      {error && <Alert kind="err">{error}</Alert>}
      {ready && data && (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[["Tổng số lịch", data.total], ["Đã đặt", data.tong.daDat], ["Đã hoàn thành", data.tong.daHoanThanh], ["Đã hủy", data.tong.daHuy]].map(([l, v]) => (
              <div key={l as string} className="panel border-t-[3px] border-t-gold-bright p-4">
                <div className="text-2xl font-extrabold text-ink num">{v}</div><div className="mt-1 text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>
          <section className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr><th className="th">Mã</th><th className="th">Ngày</th><th className="th">Giờ</th><th className="th">Hội viên</th><th className="th">PT</th><th className="th">Trạng thái</th><th className="th">Đánh giá</th><th className="th" /></tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.maLH} className="hover:bg-gold-wash/40">
                      <td className="td text-xs text-muted num">#{r.maLH}</td>
                      <td className="td font-semibold num">{fmtDate(r.ngay)}</td>
                      <td className="td num">{r.gioBatDau}–{r.gioKetThuc}</td>
                      <td className="td">{r.tenHV}</td>
                      <td className="td">{r.tenPT}</td>
                      <td className="td"><StatusBadge s={r.trangThai} /></td>
                      <td className="td text-xs num">{r.soSao ? `★ ${r.soSao}/5` : "—"}</td>
                      <td className="td whitespace-nowrap text-right">
                        {r.trangThai === "DaDat" && <button className="btn btn-line !mr-1 !px-2.5 !py-1 !text-xs" onClick={() => markDone(r)}>Hoàn thành</button>}
                        {r.coTheHuy && <button className="btn btn-danger !px-2.5 !py-1 !text-xs" onClick={() => { setTarget(r); setErr(null); }}>Hủy</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.rows.length === 0 && <Empty>Không có lịch hẹn nào khớp bộ lọc.</Empty>}
            <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} />
          </section>
        </>
      )}
      {!ready && !loading && <section className="panel"><Empty>Chọn hội viên hoặc PT để xem lịch sử.</Empty></section>}

      {target && (
        <Modal title="Hủy lịch hẹn PT?" onClose={() => setTarget(null)}>
          <p className="text-sm">Buổi tập <b className="num">{fmtDate(target.ngay)} {target.gioBatDau}–{target.gioKetThuc}</b> giữa <b>{target.tenHV}</b> và <b>{target.tenPT}</b> sẽ bị hủy.</p>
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

export default function BranchHistoryPage() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
