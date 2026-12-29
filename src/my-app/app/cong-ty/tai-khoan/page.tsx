"use client";
import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import type { HoiVien, NhanVien, Role, TaiKhoan } from "@/lib/types";
import { ALL_ROLES, STAFF_NV_ROLES } from "@/lib/types";
import { ROLE_LABEL_MAP } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead, Picker } from "@/components/ui";
import { useToast } from "@/components/toast";

type Created = { tenDangNhap: string; hoTen: string; matKhau: string };

export default function TaiKhoanPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [vt, setVt] = useState("");
  const { data, loading, error, reload } = useApi<TaiKhoan[]>(`/api/tai-khoan?${new URLSearchParams({ ...(dq ? { q: dq } : {}), ...(vt ? { vaiTro: vt } : {}) })}`);

  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("QuanLyCN");
  const [nv, setNv] = useState<NhanVien | null>(null);
  const [hv, setHv] = useState<HoiVien | null>(null);
  const [hoTen, setHoTen] = useState("");
  const [ten, setTen] = useState("");
  const [mk, setMk] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);

  const needsNV = STAFF_NV_ROLES.includes(role);

  async function create() {
    setBusy(true); setErr(null);
    try {
      const r = await api<Created>("/api/tai-khoan", {
        method: "POST",
        json: { vaiTro: role, maNV: nv?.maNV, maHV: hv?.maHV, hoTen, tenDangNhap: ten || undefined, matKhau: mk || undefined },
      });
      setOpen(false);
      setCreated(r);
      setNv(null); setHv(null); setHoTen(""); setTen(""); setMk("");
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally { setBusy(false); }
  }

  async function act(t: TaiKhoan, hanhDong: "datLaiMatKhau" | "khoa" | "mo") {
    if (hanhDong === "khoa" && !confirm(`Khóa tài khoản ${t.tenDangNhap}? Người này sẽ bị đăng xuất ngay.`)) return;
    if (hanhDong === "datLaiMatKhau" && !confirm(`Đặt lại mật khẩu cho ${t.tenDangNhap}?`)) return;
    try {
      const r = await api<{ matKhau?: string }>(`/api/tai-khoan/${t.maTK}`, { method: "PATCH", json: { hanhDong } });
      if (r.matKhau) setCreated({ tenDangNhap: t.tenDangNhap, hoTen: t.hoTen, matKhau: r.matKhau });
      else toast("ok", hanhDong === "khoa" ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
      reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  const ready = needsNV ? !!nv : role === "HoiVien" ? !!hv : hoTen.trim().length > 1 && ten.trim().length >= 3;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        title="Quản lý tài khoản (6 vai trò theo ERD)"
        sub="Ban giám đốc (Cấp Công ty), Quản lý chi nhánh / Lễ tân / Nhân viên bán hàng / HLV PT (NHAN_VIEN) và Hội viên (HOI_VIEN)."
        right={<button className="btn btn-gold" onClick={() => { setOpen(true); setErr(null); }}>+ Tạo tài khoản</button>}
      />
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <input className="field max-w-64" placeholder="Tìm tên đăng nhập, họ tên…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="field w-56" value={vt} onChange={(e) => setVt(e.target.value)}>
            <option value="">Mọi vai trò</option>
            {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL_MAP[r]}</option>)}
          </select>
        </div>
        {error && <div className="p-4"><Alert kind="err">{error}</Alert></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr>
                <th className="th">Tên đăng nhập</th><th className="th">Họ tên</th><th className="th">Vai trò</th>
                <th className="th">Liên kết / Chi nhánh</th><th className="th">Đăng nhập cuối</th><th className="th">Trạng thái</th><th className="th" />
              </tr>
            </thead>
            <tbody>
              {data?.map((t) => (
                <tr key={t.maTK} className="hover:bg-gold-wash/40">
                  <td className="td font-semibold text-ink">{t.tenDangNhap}</td>
                  <td className="td">{t.hoTen}</td>
                  <td className="td"><span className="rounded bg-wash px-2 py-0.5 text-xs font-semibold text-ink">{ROLE_LABEL_MAP[t.vaiTro] ?? t.vaiTro}</span></td>
                  <td className="td text-xs text-muted num">
                    {t.maNV ? `NV #${t.maNV}` : t.maHV ? `HV #${t.maHV}` : "Toàn hệ thống"}
                    {t.tenCN && <div className="text-gold-deep">{t.tenCN.replace("FitLife Hub - ", "")}</div>}
                  </td>
                  <td className="td text-xs text-muted num">{t.dangNhapCuoi ?? "Chưa đăng nhập"}</td>
                  <td className="td">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${t.trangThai === "HoatDong" ? "border-good/30 bg-good-wash text-good" : "border-danger/30 bg-danger-wash text-danger"}`}>
                      {t.trangThai === "HoatDong" ? "Hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="td whitespace-nowrap text-right">
                    <button className="btn btn-line !px-3 !py-1" onClick={() => act(t, "datLaiMatKhau")}>Đặt lại MK</button>{" "}
                    {t.trangThai === "HoatDong"
                      ? <button className="btn btn-danger !px-3 !py-1" onClick={() => act(t, "khoa")}>Khóa</button>
                      : <button className="btn btn-line !px-3 !py-1" onClick={() => act(t, "mo")}>Mở khóa</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && data?.length === 0 && <Empty>Chưa có tài khoản nào khớp bộ lọc.</Empty>}
      </section>

      {open && (
        <Modal title="Tạo tài khoản mới" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="vt">Vai trò</Label>
              <select id="vt" className="field" value={role} onChange={(e) => { setRole(e.target.value as Role); setNv(null); setHv(null); setErr(null); }}>
                {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL_MAP[r]}</option>)}
              </select>
            </div>
            {needsNV && (
              <Picker<NhanVien>
                label="Nhân viên (liên kết NHAN_VIEN.MaNV)" placeholder="Tên, SĐT hoặc mã nhân viên" value={nv} onChange={setNv}
                urlFor={(x) => `/api/nhan-su?q=${encodeURIComponent(x)}`}
                getKey={(p) => p.maNV} primary={(p) => p.hoTen}
                secondary={(p) => `#${p.maNV} · ${p.chucVu ?? ""} · ${p.tenCN.replace("FitLife Hub - ", "")}`}
              />
            )}
            {role === "HoiVien" && (
              <Picker<HoiVien>
                label="Hội viên" placeholder="Tên, SĐT hoặc mã hội viên" value={hv} onChange={setHv}
                urlFor={(x) => `/api/hoi-vien?q=${encodeURIComponent(x)}`}
                getKey={(h) => h.maHV} primary={(h) => h.hoTen} secondary={(h) => `#${h.maHV}${h.sdt ? " · " + h.sdt : ""}`}
              />
            )}
            {role === "BanGiamDoc" && <div><Label htmlFor="ht">Họ tên</Label><input id="ht" className="field" value={hoTen} onChange={(e) => setHoTen(e.target.value)} /></div>}
            <div className="grid grid-cols-2 gap-4">
              <div><Label htmlFor="tdn">Tên đăng nhập</Label><input id="tdn" className="field" placeholder={role === "BanGiamDoc" ? "bắt buộc" : "để trống = tự đặt"} value={ten} onChange={(e) => setTen(e.target.value.toLowerCase())} /></div>
              <div><Label htmlFor="mk">Mật khẩu</Label><input id="mk" className="field" placeholder="để trống = tự tạo" value={mk} onChange={(e) => setMk(e.target.value)} /></div>
            </div>
            {err && <Alert kind="err">{err}</Alert>}
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn btn-line" onClick={() => setOpen(false)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy || !ready} onClick={create}>{busy ? "Đang tạo…" : "Tạo tài khoản"}</button>
            </div>
          </div>
        </Modal>
      )}

      {created && (
        <Modal title="Thông tin đăng nhập" onClose={() => setCreated(null)}>
          <Alert kind="info" title="Chỉ hiển thị một lần">Hãy gửi thông tin này cho {created.hoTen}. Sau khi đóng, hệ thống không thể xem lại mật khẩu.</Alert>
          <dl className="mt-4 space-y-2 rounded-md border border-line bg-wash p-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Tên đăng nhập</dt><dd className="font-bold">{created.tenDangNhap}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Mật khẩu</dt><dd className="font-mono font-bold">{created.matKhau}</dd></div>
          </dl>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn btn-line" onClick={() => { navigator.clipboard?.writeText(`${created.tenDangNhap} / ${created.matKhau}`); toast("ok", "Đã sao chép."); }}>Sao chép</button>
            <button className="btn btn-ink" onClick={() => setCreated(null)}>Đã lưu, đóng</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
