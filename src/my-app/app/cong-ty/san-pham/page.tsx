"use client";

import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import type { TonKhoRow } from "@/lib/types";
import { fmtMoney } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

type ProductForm = { tenSP: string; loai: string; giaBan: number; mucTonToiThieu: number };
const blank: ProductForm = { tenSP: "", loai: "", giaBan: 0, mucTonToiThieu: 0 };

export default function QuanLySanPhamPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<TonKhoRow[]>(`/api/san-pham?q=${encodeURIComponent(dq)}`);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TonKhoRow | null>(null);
  const [form, setForm] = useState<ProductForm>(blank);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function save() {
    setBusy(true); setFormError(null);
    try {
      const payload = { tenSP: form.tenSP.trim(), loai: form.loai.trim() || null, giaBan: form.giaBan, mucTonToiThieu: form.mucTonToiThieu };
      if (editing) await api(`/api/san-pham/${editing.maSP}`, { method: "PATCH", json: payload });
      else await api("/api/san-pham", { method: "POST", json: payload });
      toast("ok", editing ? "Đã cập nhật sản phẩm." : "Đã thêm sản phẩm.");
      setOpen(false); reload();
    } catch (e) { setFormError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function remove(p: TonKhoRow) {
    if (!confirm(`Xóa sản phẩm "${p.tenSP}"?`)) return;
    try { await api(`/api/san-pham/${p.maSP}`, { method: "DELETE" }); toast("ok", "Đã xóa sản phẩm."); reload(); }
    catch (e) { toast("err", (e as Error).message); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead title="Quản lý sản phẩm" sub="Thêm, sửa và xóa danh mục sản phẩm bán lẻ." right={<button className="btn btn-gold" onClick={() => { setEditing(null); setForm(blank); setFormError(null); setOpen(true); }}>+ Thêm sản phẩm</button>} />
      {error && <Alert kind="err">{error}</Alert>}
      <section className="panel overflow-hidden">
        <div className="border-b border-line p-4"><input className="field max-w-96" placeholder="Tìm tên hoặc loại sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-sm">
          <thead><tr><th className="th">Sản phẩm</th><th className="th">Loại</th><th className="th text-right">Giá bán</th><th className="th text-right">Tồn tối thiểu</th><th className="th" /></tr></thead>
          <tbody>{data?.map((p) => <tr key={p.maSP} className="hover:bg-gold-wash/40">
            <td className="td font-semibold text-ink">{p.tenSP}<div className="text-xs text-muted num">#{p.maSP}</div></td>
            <td className="td">{p.loai || "—"}</td><td className="td text-right num">{fmtMoney(p.giaBan)}</td><td className="td text-right num">{p.mucTonToiThieu}</td>
            <td className="td text-right whitespace-nowrap"><button className="btn btn-line !px-3 !py-1" onClick={() => { setEditing(p); setForm({ tenSP: p.tenSP, loai: p.loai ?? "", giaBan: p.giaBan, mucTonToiThieu: p.mucTonToiThieu }); setFormError(null); setOpen(true); }}>Sửa</button>{" "}<button className="btn btn-danger !px-3 !py-1" onClick={() => remove(p)}>Xóa</button></td>
          </tr>)}</tbody>
        </table></div>
        {!loading && data?.length === 0 && <Empty>Không có sản phẩm nào.</Empty>}
      </section>
      {open && <Modal title={editing ? "Sửa sản phẩm" : "Thêm sản phẩm"} onClose={() => setOpen(false)}>
        <div className="space-y-4">
          <div><Label htmlFor="sp-ten">Tên sản phẩm</Label><input id="sp-ten" className="field" value={form.tenSP} onChange={(e) => setForm({ ...form, tenSP: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label htmlFor="sp-loai">Loại</Label><input id="sp-loai" className="field" value={form.loai} onChange={(e) => setForm({ ...form, loai: e.target.value })} /></div>
            <div><Label htmlFor="sp-gia">Giá bán</Label><input id="sp-gia" type="number" min={0} className="field num" value={form.giaBan} onChange={(e) => setForm({ ...form, giaBan: Number(e.target.value) })} /></div>
          </div>
          <div><Label htmlFor="sp-ton">Mức tồn tối thiểu</Label><input id="sp-ton" type="number" min={0} className="field num" value={form.mucTonToiThieu} onChange={(e) => setForm({ ...form, mucTonToiThieu: Number(e.target.value) })} /></div>
          {formError && <Alert kind="err">{formError}</Alert>}
          <div className="flex justify-end gap-2"><button className="btn btn-line" onClick={() => setOpen(false)}>Hủy</button><button className="btn btn-gold" disabled={busy || form.tenSP.trim().length < 2} onClick={save}>{busy ? "Đang lưu…" : "Lưu"}</button></div>
        </div>
      </Modal>}
    </div>
  );
}
