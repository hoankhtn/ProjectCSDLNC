"use client";

import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import type { HoiVien } from "@/lib/types";
import { fmtMoney } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

type MemberForm = { hoTen: string; sdt: string; email: string; cccd: string; gioiTinh: string; ngaySinh: string };
const blank: MemberForm = { hoTen: "", sdt: "", email: "", cccd: "", gioiTinh: "", ngaySinh: "" };

export default function QuanLyHoiVienPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<HoiVien[]>(`/api/hoi-vien?q=${encodeURIComponent(dq)}&manage=1`);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<HoiVien | null>(null);
  const [form, setForm] = useState<MemberForm>(blank);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function save() {
    setBusy(true); setFormError(null);
    try {
      const payload = { ...form, sdt: form.sdt || null, email: form.email || null, cccd: form.cccd || null, gioiTinh: form.gioiTinh || null, ngaySinh: form.ngaySinh || null };
      if (editing) await api(`/api/hoi-vien/${editing.maHV}`, { method: "PATCH", json: payload });
      else await api("/api/hoi-vien", { method: "POST", json: payload });
      toast("ok", editing ? "Đã cập nhật hội viên." : "Đã thêm hội viên.");
      setOpen(false); reload();
    } catch (e) { setFormError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function remove(h: HoiVien) {
    if (!confirm(`Xóa hội viên "${h.hoTen}"?`)) return;
    try {
      await api(`/api/hoi-vien/${h.maHV}`, { method: "DELETE" });
      toast("ok", "Đã xóa hội viên.");
      reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  function edit(h: HoiVien) {
    setEditing(h);
    setForm({ hoTen: h.hoTen, sdt: h.sdt ?? "", email: h.email ?? "", cccd: h.cccd ?? "", gioiTinh: "", ngaySinh: "" });
    setFormError(null); setOpen(true);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead title="Quản lý hội viên" sub="Thêm, tìm kiếm, sửa và xóa hồ sơ hội viên." right={<button className="btn btn-gold" onClick={() => { setEditing(null); setForm(blank); setFormError(null); setOpen(true); }}>+ Thêm hội viên</button>} />
      {error && <Alert kind="err">{error}</Alert>}
      <section className="panel overflow-hidden">
        <div className="border-b border-line p-4"><input className="field max-w-96" placeholder="Tên, SĐT, email, CCCD hoặc mã HV…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr><th className="th">Hội viên</th><th className="th">Liên hệ</th><th className="th">CCCD</th><th className="th">Hạng</th><th className="th text-right">Chi tiêu</th><th className="th" /></tr></thead>
            <tbody>{data?.map((h) => (
              <tr key={h.maHV} className="hover:bg-gold-wash/40">
                <td className="td font-semibold text-ink">{h.hoTen}<div className="text-xs text-muted num">#{h.maHV}</div></td>
                <td className="td text-xs">{h.sdt || "—"}<div className="text-muted">{h.email || "—"}</div></td>
                <td className="td num">{h.cccd || "—"}</td>
                <td className="td"><span className="rounded bg-gold-wash px-2 py-1 text-xs font-semibold">{h.tenHang ?? "Silver"}</span></td>
                <td className="td text-right num">{fmtMoney(h.tongChiTieuNam ?? 0)}</td>
                <td className="td text-right whitespace-nowrap"><button className="btn btn-line !px-3 !py-1" onClick={() => edit(h)}>Sửa</button>{" "}<button className="btn btn-danger !px-3 !py-1" onClick={() => remove(h)}>Xóa</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!loading && data?.length === 0 && <Empty>Không có hội viên nào khớp.</Empty>}
      </section>
      {open && <Modal title={editing ? "Sửa hội viên" : "Thêm hội viên"} onClose={() => setOpen(false)}>
        <div className="space-y-4">
          <div><Label htmlFor="hv-ten">Họ tên</Label><input id="hv-ten" className="field" value={form.hoTen} onChange={(e) => setForm({ ...form, hoTen: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label htmlFor="hv-sdt">SĐT</Label><input id="hv-sdt" className="field" value={form.sdt} onChange={(e) => setForm({ ...form, sdt: e.target.value })} /></div>
            <div><Label htmlFor="hv-email">Email</Label><input id="hv-email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label htmlFor="hv-cccd">CCCD</Label><input id="hv-cccd" className="field" value={form.cccd} onChange={(e) => setForm({ ...form, cccd: e.target.value })} /></div>
            <div><Label htmlFor="hv-ngaysinh">Ngày sinh</Label><input id="hv-ngaysinh" type="date" className="field" value={form.ngaySinh} onChange={(e) => setForm({ ...form, ngaySinh: e.target.value })} /></div>
          </div>
          <div><Label htmlFor="hv-gioitinh">Giới tính</Label><select id="hv-gioitinh" className="field" value={form.gioiTinh} onChange={(e) => setForm({ ...form, gioiTinh: e.target.value })}><option value="">Chưa chọn</option><option>Nam</option><option>Nữ</option><option>Khác</option></select></div>
          {formError && <Alert kind="err">{formError}</Alert>}
          <div className="flex justify-end gap-2"><button className="btn btn-line" onClick={() => setOpen(false)}>Hủy</button><button className="btn btn-gold" disabled={busy || form.hoTen.trim().length < 2} onClick={save}>{busy ? "Đang lưu…" : "Lưu"}</button></div>
        </div>
      </Modal>}
    </div>
  );
}
