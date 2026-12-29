"use client";
import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { TonKhoRow } from "@/lib/types";
import { fmtMoney } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

const LOAI_SP = ["Thuc pham bo sung", "Phu kien", "Do tap"];

export default function TonKhoPage() {
  const toast = useToast();
  const { maCN, tenCN } = useBranch();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [loai, setLoai] = useState("");
  const [sapHet, setSapHet] = useState(false);

  const [edit, setEdit] = useState<TonKhoRow | null>(null);
  const [delta, setDelta] = useState(10);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const qs = new URLSearchParams({ maCN: String(maCN), ...(dq ? { q: dq } : {}), ...(loai ? { loai } : {}), ...(sapHet ? { sapHet: "1" } : {}) });
  const { data, loading, error, reload } = useApi<TonKhoRow[]>(`/api/ton-kho?${qs}`);

  async function submitAdjust() {
    if (!edit) return;
    setBusy(true); setErr(null);
    try {
      await api("/api/ton-kho", { method: "POST", json: { maCN, maSP: edit.maSP, soLuongThayDoi: delta } });
      toast("ok", `Đã điều chỉnh tồn kho ${edit.tenSP}.`);
      setEdit(null);
      reload();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  const lowCount = (data ?? []).filter((r) => r.sapHet).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BranchBar />
      <PageHead
        title="Báo cáo tồn kho sản phẩm"
        sub={`Quản lý số lượng tồn kho thực phẩm bổ sung, phụ kiện & đồ tập tại ${tenCN} (bảng TON_KHO, cập nhật qua sp_DieuChinhTonKho).`}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel border-t-[3px] border-t-gold-bright p-4"><div className="text-2xl font-extrabold text-ink num">{data?.length ?? "—"}</div><div className="text-xs text-muted">Mã sản phẩm đang theo dõi</div></div>
        <div className="panel border-t-[3px] border-t-danger p-4"><div className="text-2xl font-extrabold text-danger num">{lowCount}</div><div className="text-xs text-muted">Sản phẩm dưới/chạm mức tồn tối thiểu</div></div>
        <div className="panel border-t-[3px] border-t-gold-bright p-4"><div className="text-2xl font-extrabold text-ink num">{data ? data.reduce((s, r) => s + r.soLuongTon, 0) : "—"}</div><div className="text-xs text-muted">Tổng số lượng đơn vị tồn</div></div>
      </div>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <input className="field max-w-60" placeholder="Tìm tên sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="field w-48" value={loai} onChange={(e) => setLoai(e.target.value)}>
            <option value="">Mọi loại sản phẩm</option>
            {LOAI_SP.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#c9a227]" checked={sapHet} onChange={(e) => setSapHet(e.target.checked)} />
            Chỉ hiện sắp hết hàng
          </label>
        </div>
        {error && <div className="p-4"><Alert kind="err">{error}</Alert></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr>
                <th className="th">Sản phẩm</th><th className="th">Loại</th><th className="th text-right">Giá bán</th>
                <th className="th text-right">Mức tối thiểu</th><th className="th text-right">Số lượng tồn</th><th className="th">Trạng thái</th><th className="th" />
              </tr>
            </thead>
            <tbody>
              {data?.map((r) => (
                <tr key={r.maSP} className="hover:bg-gold-wash/40">
                  <td className="td font-semibold text-ink">{r.tenSP}<div className="text-xs font-normal text-muted num">#{r.maSP}</div></td>
                  <td className="td text-xs">{r.loai}</td>
                  <td className="td text-right num">{fmtMoney(r.giaBan)}</td>
                  <td className="td text-right text-muted num">{r.mucTonToiThieu}</td>
                  <td className="td text-right font-extrabold num">{r.soLuongTon}</td>
                  <td className="td">
                    {r.sapHet ? (
                      <span className="rounded-full border border-danger/30 bg-danger-wash px-2.5 py-0.5 text-xs font-semibold text-danger">Sắp hết</span>
                    ) : (
                      <span className="rounded-full border border-good/30 bg-good-wash px-2.5 py-0.5 text-xs font-semibold text-good">Ổn định</span>
                    )}
                  </td>
                  <td className="td text-right">
                    <button className="btn btn-line !px-3 !py-1 !text-xs" onClick={() => { setEdit(r); setDelta(20); setErr(null); }}>Nhập / Xuất</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && data?.length === 0 && <Empty>Không có sản phẩm nào khớp bộ lọc.</Empty>}
      </section>

      {edit && (
        <Modal title={`Điều chỉnh tồn kho: ${edit.tenSP}`} onClose={() => setEdit(null)}>
          <div className="space-y-4">
            <p className="text-sm text-muted">Tồn hiện tại tại <b>{tenCN}</b>: <b className="text-ink num">{edit.soLuongTon}</b>. Nhập số dương để nhập kho, số âm để xuất kho.</p>
            <div>
              <Label htmlFor="tk-d">Số lượng thay đổi</Label>
              <input id="tk-d" type="number" className="field num" value={delta} onChange={(e) => setDelta(Number(e.target.value))} />
              <p className="mt-1 text-xs text-muted num">Tồn sau điều chỉnh: <b>{edit.soLuongTon + delta}</b></p>
            </div>
            {err && <Alert kind="err">{err}</Alert>}
            <div className="flex justify-end gap-2">
              <button className="btn btn-line" onClick={() => setEdit(null)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy || delta === 0} onClick={submitAdjust}>{busy ? "Đang lưu…" : "Xác nhận"}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
