"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, useApi } from "@/lib/client";
import type { HoiVien, LichHen, LichSuKetQua, PT } from "@/lib/types";
import { fmtDate } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead, Pager, Picker, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

function Content() {
  const toast = useToast();
  const sp = useSearchParams();
  const [mode, setMode] = useState<"hv" | "pt">("hv");
  const [hv, setHv] = useState<HoiVien | null>(null);
  const [pt, setPt] = useState<PT | null>(null);
  const [tt, setTt] = useState("");
  const [tu, setTu] = useState("");
  const [den, setDen] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<LichHen | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Mo tu link "Xem lich su" cua trang dat lich: /lich-su?maHV=123
  const initHv = sp.get("maHV");
  const { data: preset } = useApi<HoiVien[]>(initHv && !hv ? `/api/hoi-vien?q=${initHv}` : null);
  useEffect(() => {
    const f = preset?.find((h) => String(h.maHV) === initHv);
    if (f) setHv(f);
  }, [preset, initHv]);

  const subject = mode === "hv" ? hv : pt;
  const qs = new URLSearchParams({ page: String(page) });
  if (mode === "hv" && hv) qs.set("maHV", String(hv.maHV));
  if (mode === "pt" && pt) qs.set("maPT", String(pt.maPT));
  if (tt) qs.set("trangThai", tt);
  if (tu) qs.set("tu", tu);
  if (den) qs.set("den", den);
  const { data, loading, error, reload } = useApi<LichSuKetQua>(subject ? `/api/lich-hen?${qs}` : null);

  async function confirmCancel() {
    if (!target) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/lich-hen/${target.maLH}/huy`, { method: "POST" });
      toast("ok", `Đã hủy lịch #${target.maLH}.`);
      setTarget(null);
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title="Lịch sử tập luyện PT & hủy lịch" sub="Tra cứu toàn bộ buổi tập PT của một hội viên hoặc một huấn luyện viên. Lịch ở trạng thái “Đã đặt” và chưa đến giờ có thể hủy." />

      <section className="panel mb-6 p-5">
        <div className="mb-4 inline-flex rounded-md border border-line p-0.5" role="tablist">
          {([["hv", "Theo hội viên"], ["pt", "Theo PT"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setPage(1); }}
              className={`rounded px-4 py-1.5 text-sm font-semibold ${mode === k ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          {mode === "hv" ? (
            <Picker<HoiVien> label="Hội viên" placeholder="Tên, SĐT hoặc mã hội viên" value={hv} onChange={resetPage(setHv)}
              urlFor={(q) => `/api/hoi-vien?q=${encodeURIComponent(q)}`} getKey={(h) => h.maHV} primary={(h) => h.hoTen} secondary={(h) => `#${h.maHV}${h.sdt ? " · " + h.sdt : ""}`} />
          ) : (
            <Picker<PT> label="Huấn luyện viên" placeholder="Tên hoặc mã PT" value={pt} onChange={resetPage(setPt)}
              urlFor={(q) => `/api/pt?q=${encodeURIComponent(q)}`} getKey={(p) => p.maPT} primary={(p) => p.hoTen} secondary={(p) => `#${p.maPT}`} />
          )}
          <div>
            <Label htmlFor="tt">Trạng thái</Label>
            <select id="tt" className="field" value={tt} onChange={(e) => { setTt(e.target.value); setPage(1); }}>
              <option value="">Tất cả</option><option value="DaDat">Đã đặt</option><option value="DaHoanThanh">Đã hoàn thành</option><option value="DaHuy">Đã hủy</option>
            </select>
          </div>
          <div><Label htmlFor="tu">Từ ngày</Label><input id="tu" type="date" className="field" value={tu} onChange={(e) => { setTu(e.target.value); setPage(1); }} /></div>
          <div><Label htmlFor="den">Đến ngày</Label><input id="den" type="date" className="field" value={den} onChange={(e) => { setDen(e.target.value); setPage(1); }} /></div>
        </div>
      </section>

      {!subject && <section className="panel"><Empty>Chọn {mode === "hv" ? "hội viên" : "PT"} để xem lịch sử các buổi tập.</Empty></section>}
      {error && <Alert kind="err">{error}</Alert>}

      {subject && data && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-4">
            {[
              ["Tổng số lịch", data.total], ["Đã đặt", data.tong.daDat], ["Đã hoàn thành", data.tong.daHoanThanh], ["Đã hủy", data.tong.daHuy],
            ].map(([l, v]) => (
              <div key={l as string} className="panel border-t-[3px] border-t-gold-bright p-4">
                <div className="text-2xl font-extrabold text-ink num">{v}</div>
                <div className="mt-1 text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>
          <section className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Mã</th><th className="th">Ngày</th><th className="th">Giờ</th>
                    <th className="th">{mode === "hv" ? "PT" : "Hội viên"}</th><th className="th">Chi nhánh</th><th className="th">Trạng thái</th><th className="th" />
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.maLH} className="hover:bg-gold-wash/40">
                      <td className="td num text-muted">#{r.maLH}</td>
                      <td className="td font-semibold num">{fmtDate(r.ngay)}</td>
                      <td className="td num">{r.gioBatDau}–{r.gioKetThuc}</td>
                      <td className="td">{mode === "hv" ? r.tenPT : r.tenHV}</td>
                      <td className="td text-muted">{r.tenCN}</td>
                      <td className="td"><StatusBadge s={r.trangThai} /></td>
                      <td className="td text-right">
                        {r.coTheHuy && <button className="btn btn-danger !px-3 !py-1" onClick={() => { setTarget(r); setErr(null); }}>Hủy lịch</button>}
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
      {subject && loading && !data && <section className="panel"><Empty>Đang tải…</Empty></section>}

      {target && (
        <Modal title="Hủy lịch hẹn PT?" onClose={() => setTarget(null)}>
          <p className="text-sm">
            Buổi tập <b className="num">{fmtDate(target.ngay)} {target.gioBatDau}–{target.gioKetThuc}</b> giữa hội viên <b>{target.tenHV}</b> và <b>{target.tenPT}</b> tại {target.tenCN} sẽ chuyển sang trạng thái “Đã hủy” và khung giờ được giải phóng cho người khác đặt.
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

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  );
}
