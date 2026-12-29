"use client";
import { useMemo, useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import type { ChiNhanh, DichVuChiNhanh, GoiDichVu, GoiInput } from "@/lib/types";
import { DICH_VU_YEU_CAU, GOI_TRANG_THAI, fmtMoney } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

const LOAI = Object.keys(DICH_VU_YEU_CAU);
const BLANK: GoiInput = { tenGoi: "", loaiGoi: "Gym", thoiHanThang: 3, soBuoiPT: 0, giaTien: 0, trangThai: GOI_TRANG_THAI.dangBan };

export default function GoiDichVuPage() {
  const toast = useToast();
  const { data: branches } = useApi<ChiNhanh[]>("/api/chi-nhanh");
  const [pickedCN, setMaCN] = useState<number | null>(null);
  const maCN = pickedCN ?? branches?.[0]?.maCN ?? null;
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [loai, setLoai] = useState("");
  const [onlyAvail, setOnlyAvail] = useState(false);
  const [edit, setEdit] = useState<{ id: number | null; form: GoiInput } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const cn = branches?.find((b) => b.maCN === maCN);

  const qs = new URLSearchParams({ maCN: String(maCN ?? ""), ...(dq ? { q: dq } : {}), ...(loai ? { loai } : {}) });
  const { data: goi, loading, error, reload } = useApi<GoiDichVu[]>(maCN ? `/api/goi?${qs}` : null);
  const { data: dv, reload: reloadDv } = useApi<DichVuChiNhanh[]>(maCN ? `/api/chi-nhanh/${maCN}/dich-vu` : null);

  const rows = useMemo(() => (goi ?? []).filter((g) => !onlyAvail || g.banTaiChiNhanh), [goi, onlyAvail]);
  const stats = useMemo(() => {
    const all = goi ?? [];
    return {
      ban: all.filter((g) => g.banTaiChiNhanh).length,
      thieu: all.filter((g) => g.trangThai === GOI_TRANG_THAI.dangBan && g.thieuDichVu.length > 0).length,
      hl: all.reduce((s, g) => s + g.dangHieuLucTaiCN, 0),
    };
  }, [goi]);

  async function toggleDv(d: DichVuChiNhanh) {
    if (!maCN) return;
    try {
      await api(`/api/chi-nhanh/${maCN}/dich-vu`, { method: "POST", json: { maDV: d.maDV, bat: !d.coTaiChiNhanh } });
      reloadDv();
      reload();
    } catch (e) {
      toast("err", (e as Error).message);
    }
  }

  async function save() {
    if (!edit) return;
    setSaving(true);
    setFormErr(null);
    try {
      if (edit.id) await api(`/api/goi/${edit.id}`, { method: "PATCH", json: edit.form });
      else await api("/api/goi", { method: "POST", json: edit.form });
      toast("ok", edit.id ? "Đã cập nhật gói dịch vụ." : "Đã thêm gói dịch vụ mới.");
      setEdit(null);
      reload();
    } catch (e) {
      setFormErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function removeGoi(g: GoiDichVu) {
    if (!confirm(`Xóa gói "${g.tenGoi}"? Hệ thống sẽ từ chối nếu gói đã được mua.`)) return;
    try {
      await api(`/api/goi/${g.maGoi}`, { method: "DELETE" });
      toast("ok", "Đã xóa gói dịch vụ.");
      reload();
    } catch (e) {
      toast("err", (e as Error).message);
    }
  }

  const set = <K extends keyof GoiInput>(k: K, v: GoiInput[K]) => setEdit((s) => (s ? { ...s, form: { ...s.form, [k]: v } } : s));
  const loaiOptions = edit && edit.form.loaiGoi && !LOAI.includes(edit.form.loaiGoi) ? [...LOAI, edit.form.loaiGoi] : LOAI;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        title="Danh mục gói dịch vụ toàn hệ thống"
        sub="Quản lý danh mục gói (thêm mới, sửa giá, ngừng kinh doanh) và kiểm tra dịch vụ đáp ứng tại từng chi nhánh."
        right={<button className="btn btn-gold" onClick={() => { setEdit({ id: null, form: BLANK }); setFormErr(null); }}>+ Thêm gói mới</button>}
      />

      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <section className="panel p-5">
            <Label htmlFor="cn">Xem theo chi nhánh</Label>
            <select id="cn" className="field" value={maCN ?? ""} onChange={(e) => setMaCN(Number(e.target.value))}>
              {branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN}</option>)}
            </select>
            {cn && (
              <dl className="mt-4 space-y-1.5 text-sm">
                <div className="flex gap-2"><dt className="w-20 shrink-0 text-muted">Địa chỉ</dt><dd>{cn.diaChi}</dd></div>
                <div className="flex gap-2"><dt className="w-20 shrink-0 text-muted">Điện thoại</dt><dd className="num">{cn.sdt}</dd></div>
                <div className="flex gap-2"><dt className="w-20 shrink-0 text-muted">Giờ mở cửa</dt><dd className="num">{cn.gioMoCua}–{cn.gioDongCua}</dd></div>
              </dl>
            )}
          </section>

          <section className="panel p-5">
            <h2 className="text-sm font-bold text-ink">Dịch vụ tại chi nhánh</h2>
            <p className="mb-3 mt-0.5 text-xs text-muted">Bấm để bật/tắt. Gói thiếu dịch vụ yêu cầu sẽ không bán được.</p>
            <div className="flex flex-wrap gap-1.5">
              {dv?.map((d) => (
                <button key={d.maDV} type="button" aria-pressed={d.coTaiChiNhanh} onClick={() => toggleDv(d)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    d.coTaiChiNhanh ? "border-gold-deep bg-gold-bright text-ink" : "border-line bg-paper text-muted line-through hover:border-gold"
                  }`}>
                  {d.tenDV === "Huan luyen vien ca nhan" ? "PT cá nhân" : d.tenDV}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Gói bán được tại đây", stats.ban],
              ["Gói đang kinh doanh nhưng thiếu dịch vụ", stats.thieu],
              ["Gói đang hiệu lực của hội viên", stats.hl],
            ].map(([l, v]) => (
              <div key={l as string} className="panel border-t-[3px] border-t-gold-bright p-4">
                <div className="text-2xl font-extrabold text-ink num">{v}</div>
                <div className="mt-1 text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>

          <section className="panel overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
              <input className="field max-w-60" placeholder="Tìm tên gói…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm tên gói" />
              <select className="field w-40" value={loai} onChange={(e) => setLoai(e.target.value)} aria-label="Lọc loại gói">
                <option value="">Mọi loại gói</option>
                {LOAI.map((l) => <option key={l}>{l}</option>)}
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[#c9a227]" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} />
                Chỉ gói bán được tại chi nhánh
              </label>
            </div>
            {error && <div className="p-4"><Alert kind="err">{error}</Alert></div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Gói</th><th className="th">Loại</th><th className="th text-right">Thời hạn</th>
                    <th className="th text-right">Buổi PT</th><th className="th text-right">Giá</th>
                    <th className="th">Tại chi nhánh</th><th className="th text-right">Đã bán / đang hiệu lực</th><th className="th" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((g) => (
                    <tr key={g.maGoi} className="hover:bg-gold-wash/40">
                      <td className="td min-w-48 font-semibold text-ink">{g.tenGoi}<div className="text-xs font-normal text-muted num">#{g.maGoi}</div></td>
                      <td className="td">{g.loaiGoi}</td>
                      <td className="td whitespace-nowrap text-right num">{g.thoiHanThang} tháng</td>
                      <td className="td text-right num">{g.soBuoiPT}</td>
                      <td className="td whitespace-nowrap text-right font-semibold num">{fmtMoney(g.giaTien)}</td>
                      <td className="td">
                        {g.trangThai !== GOI_TRANG_THAI.dangBan ? (
                          <span className="rounded-full border border-line bg-[#f1efe8] px-2.5 py-0.5 text-xs font-semibold text-muted">Ngừng kinh doanh</span>
                        ) : g.banTaiChiNhanh ? (
                          <span className="whitespace-nowrap rounded-full border border-good/30 bg-good-wash px-2.5 py-0.5 text-xs font-semibold text-good">Đang bán</span>
                        ) : (
                          <span className="whitespace-nowrap rounded-full border border-danger/30 bg-danger-wash px-2.5 py-0.5 text-xs font-semibold text-danger" title={g.thieuDichVu.join(", ")}>
                            Thiếu {g.thieuDichVu.map((n) => (n === "Huan luyen vien ca nhan" ? "PT cá nhân" : n)).join(", ")}
                          </span>
                        )}
                      </td>
                      <td className="td text-right num">{g.daBanTaiCN} / <b>{g.dangHieuLucTaiCN}</b></td>
                      <td className="td text-right">
                        <button className="btn btn-line !px-3 !py-1" onClick={() => {
                          setEdit({ id: g.maGoi, form: { tenGoi: g.tenGoi, loaiGoi: g.loaiGoi ?? "", thoiHanThang: g.thoiHanThang, soBuoiPT: g.soBuoiPT, giaTien: g.giaTien, trangThai: g.trangThai } });
                          setFormErr(null);
                        }}>Sửa</button>
                        {" "}<button className="btn btn-danger !px-3 !py-1" onClick={() => removeGoi(g)}>Xóa</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!loading && rows.length === 0 && <Empty>Không có gói dịch vụ nào khớp bộ lọc.</Empty>}
            {loading && <Empty>Đang tải…</Empty>}
          </section>
        </div>
      </div>

      {edit && (
        <Modal title={edit.id ? `Sửa gói #${edit.id}` : "Thêm gói dịch vụ"} onClose={() => setEdit(null)}>
          <div className="space-y-4">
            <div><Label htmlFor="f-ten">Tên gói</Label><input id="f-ten" className="field" value={edit.form.tenGoi} onChange={(e) => set("tenGoi", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="f-loai">Loại gói</Label>
                <select id="f-loai" className="field" value={edit.form.loaiGoi} onChange={(e) => set("loaiGoi", e.target.value)}>
                  {loaiOptions.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="f-tt">Trạng thái</Label>
                <select id="f-tt" className="field" value={edit.form.trangThai} onChange={(e) => set("trangThai", e.target.value)}>
                  <option value={GOI_TRANG_THAI.dangBan}>Đang kinh doanh</option>
                  <option value={GOI_TRANG_THAI.ngung}>Ngừng kinh doanh</option>
                </select>
              </div>
              <div><Label htmlFor="f-th">Thời hạn (tháng)</Label><input id="f-th" type="number" min={1} className="field num" value={edit.form.thoiHanThang} onChange={(e) => set("thoiHanThang", Number(e.target.value))} /></div>
              <div><Label htmlFor="f-sb">Số buổi PT</Label><input id="f-sb" type="number" min={0} className="field num" value={edit.form.soBuoiPT} onChange={(e) => set("soBuoiPT", Number(e.target.value))} /></div>
            </div>
            <div><Label htmlFor="f-gia">Giá (₫)</Label><input id="f-gia" type="number" min={0} step={10000} className="field num" value={edit.form.giaTien} onChange={(e) => set("giaTien", Number(e.target.value))} /></div>
            {formErr && <Alert kind="err">{formErr}</Alert>}
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn btn-line" onClick={() => setEdit(null)}>Hủy</button>
              <button className="btn btn-gold" disabled={saving} onClick={save}>{saving ? "Đang lưu…" : "Lưu gói"}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
