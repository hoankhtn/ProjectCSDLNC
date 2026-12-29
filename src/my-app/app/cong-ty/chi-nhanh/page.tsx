"use client";

import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { ChiNhanh } from "@/lib/types";
import { Alert, Empty, Label, Modal, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

type BranchInput = {
  tenCN: string;
  diaChi: string;
  sdt: string;
  gioMoCua: string;
  gioDongCua: string;
};

const emptyBranch: BranchInput = { tenCN: "", diaChi: "", sdt: "", gioMoCua: "", gioDongCua: "" };

export default function QuanLyChiNhanhPage() {
  const toast = useToast();
  const { data: branches, loading, error, reload } = useApi<ChiNhanh[]>("/api/chi-nhanh");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ChiNhanh | null>(null);
  const [form, setForm] = useState<BranchInput>(emptyBranch);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyBranch);
    setFormError(null);
    setOpen(true);
  }

  function openEdit(branch: ChiNhanh) {
    setEditing(branch);
    setForm({
      tenCN: branch.tenCN,
      diaChi: branch.diaChi ?? "",
      sdt: branch.sdt ?? "",
      gioMoCua: branch.gioMoCua ?? "",
      gioDongCua: branch.gioDongCua ?? "",
    });
    setFormError(null);
    setOpen(true);
  }

  async function save() {
    setBusy(true);
    setFormError(null);
    try {
      const payload = {
        tenCN: form.tenCN.trim(),
        diaChi: form.diaChi.trim() || null,
        sdt: form.sdt.trim() || null,
        gioMoCua: form.gioMoCua || null,
        gioDongCua: form.gioDongCua || null,
      };
      if (editing) {
        await api(`/api/chi-nhanh/${editing.maCN}`, { method: "PATCH", json: payload });
        toast("ok", "Đã cập nhật chi nhánh.");
      } else {
        await api("/api/chi-nhanh", { method: "POST", json: payload });
        toast("ok", "Đã tạo chi nhánh.");
      }
      setOpen(false);
      reload();
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removeBranch(branch: ChiNhanh) {
    if (!confirm(`Xóa chi nhánh "${branch.tenCN}"? Hệ thống sẽ từ chối nếu chi nhánh đang có dữ liệu liên kết.`)) return;
    try {
      await api(`/api/chi-nhanh/${branch.maCN}`, { method: "DELETE" });
      toast("ok", "Đã xóa chi nhánh.");
      reload();
    } catch (e) {
      toast("err", (e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead
        title="Quản lý chi nhánh"
        sub="Thêm, sửa và xóa chi nhánh trên toàn hệ thống."
        right={<button className="btn btn-gold" onClick={openCreate}>+ Thêm chi nhánh</button>}
      />
      {error && <Alert kind="err">{error}</Alert>}
      <section className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr>
                <th className="th">Mã</th>
                <th className="th">Tên chi nhánh</th>
                <th className="th">Địa chỉ</th>
                <th className="th">SĐT</th>
                <th className="th">Giờ hoạt động</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody>
              {branches?.map((branch) => (
                <tr key={branch.maCN} className="hover:bg-gold-wash/40">
                  <td className="td text-xs text-muted num">#{branch.maCN}</td>
                  <td className="td font-semibold text-ink">{branch.tenCN}</td>
                  <td className="td">{branch.diaChi ?? "—"}</td>
                  <td className="td num">{branch.sdt ?? "—"}</td>
                  <td className="td num">{branch.gioMoCua && branch.gioDongCua ? `${branch.gioMoCua}–${branch.gioDongCua}` : "Chưa đặt"}</td>
                  <td className="td whitespace-nowrap text-right">
                    <button className="btn btn-line !px-3 !py-1" onClick={() => openEdit(branch)}>Sửa</button>{" "}
                    <button className="btn btn-danger !px-3 !py-1" onClick={() => removeBranch(branch)}>Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && <Empty>Đang tải chi nhánh…</Empty>}
        {!loading && branches?.length === 0 && <Empty>Chưa có chi nhánh nào.</Empty>}
      </section>

      {open && (
        <Modal title={editing ? "Sửa chi nhánh" : "Thêm chi nhánh"} onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="cn-ten">Tên chi nhánh</Label>
              <input id="cn-ten" className="field" value={form.tenCN} onChange={(e) => setForm({ ...form, tenCN: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="cn-diachi">Địa chỉ</Label>
              <input id="cn-diachi" className="field" value={form.diaChi} onChange={(e) => setForm({ ...form, diaChi: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="cn-sdt">Số điện thoại</Label>
              <input id="cn-sdt" className="field" value={form.sdt} onChange={(e) => setForm({ ...form, sdt: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cn-mo">Giờ mở cửa</Label>
                <input id="cn-mo" type="time" className="field" value={form.gioMoCua} onChange={(e) => setForm({ ...form, gioMoCua: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="cn-dong">Giờ đóng cửa</Label>
                <input id="cn-dong" type="time" className="field" value={form.gioDongCua} onChange={(e) => setForm({ ...form, gioDongCua: e.target.value })} />
              </div>
            </div>
            {formError && <Alert kind="err">{formError}</Alert>}
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn btn-line" onClick={() => setOpen(false)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy || form.tenCN.trim().length < 3} onClick={save}>
                {busy ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm chi nhánh"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
