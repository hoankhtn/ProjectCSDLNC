"use client";
import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import type { HoiVien, NhanVienTaiKhoan, PT, Role, TaiKhoan } from "@/lib/types";
import { Alert, Empty, Label, Modal, PageHead, Picker } from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { ROLE_SUFFIX } from "@/lib/usernames";

const ROLE: Record<Role, string> = {
  QuanLy: "Quản lý chi nhánh",
  PT: "Huấn luyện viên",
  HoiVien: "Hội viên",
  LeTan: "Lễ tân",
  NVBH: "Nhân viên bán hàng",
};
type Created = { tenDangNhap: string; hoTen: string; matKhau: string };

export default function Page() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [vt, setVt] = useState("");
  const { data, loading, error, reload } = useApi<TaiKhoan[]>(`/api/tai-khoan?${new URLSearchParams({ ...(dq ? { q: dq } : {}), ...(vt ? { vaiTro: vt } : {}) })}`);

  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("PT");
  const [pt, setPt] = useState<PT | null>(null);
  const [staff, setStaff] = useState<NhanVienTaiKhoan | null>(null);
  const [hv, setHv] = useState<HoiVien | null>(null);
  const [hoTen, setHoTen] = useState("");
  const [ten, setTen] = useState("");
  const [mk, setMk] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);

  async function create() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<Created>("/api/tai-khoan", {
        method: "POST",
        json: {
          vaiTro: role,
          maNV: role === "PT" ? pt?.maPT : role === "LeTan" || role === "NVBH" ? staff?.maNV : undefined,
          maHV: role === "HoiVien" ? hv?.maHV : undefined,
          hoTen,
          tenDangNhap: ten || undefined,
          matKhau: mk || undefined,
        },
      });
      setOpen(false);
      setCreated(r);
      setPt(null); setStaff(null); setHv(null); setHoTen(""); setTen(""); setMk("");
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function act(t: TaiKhoan, hanhDong: "datLaiMatKhau" | "khoa" | "mo") {
    if (hanhDong === "khoa" && !confirm(`Khóa tài khoản ${t.tenDangNhap}? Người này sẽ bị đăng xuất ngay.`)) return;
    if (hanhDong === "datLaiMatKhau" && !confirm(`Đặt lại mật khẩu cho ${t.tenDangNhap}?`)) return;
    try {
      const r = await api<{ matKhau?: string }>(`/api/tai-khoan/${t.maTK}`, { method: "PATCH", json: { hanhDong } });
      if (r.matKhau) setCreated({ tenDangNhap: t.tenDangNhap, hoTen: t.hoTen, matKhau: r.matKhau });
      else toast("ok", hanhDong === "khoa" ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
      reload();
    } catch (e) {
      toast("err", (e as Error).message);
    }
  }

  const isStaff = role === "PT" || role === "LeTan" || role === "NVBH";
  const defaultTen = role === "PT" ? `pt${pt?.maPT ?? ""}` : role === "HoiVien" ? `hv${hv?.maHV ?? ""}` : isStaff ? `nv${staff?.maNV ?? ""}` : "";
  const ready = role === "QuanLy" ? hoTen.trim().length > 1 && ten.trim().length >= 3 : role === "HoiVien" ? !!hv : role === "PT" ? !!pt : !!staff;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        title="Quản lý tài khoản"
        sub="Cấp tài khoản cho quản lý, PT, hội viên, lễ tân và nhân viên bán hàng. Mật khẩu chỉ hiển thị một lần khi tạo hoặc đặt lại."
        right={<button className="btn btn-gold" onClick={() => { setOpen(true); setErr(null); }}>+ Tạo tài khoản</button>}
      />
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <input className="field max-w-64" placeholder="Tìm tên đăng nhập, họ tên…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm tài khoản" />
          <select className="field w-48" value={vt} onChange={(e) => setVt(e.target.value)} aria-label="Lọc vai trò">
            <option value="">Mọi vai trò</option>{(Object.keys(ROLE) as Role[]).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
          </select>
        </div>
        {error && <div className="p-4"><Alert kind="err">{error}</Alert></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr><th className="th">Tên đăng nhập</th><th className="th">Họ tên</th><th className="th">Vai trò</th><th className="th">Liên kết</th><th className="th">Đăng nhập cuối</th><th className="th">Trạng thái</th><th className="th" /></tr></thead>
            <tbody>
              {data?.map((t) => (
                <tr key={t.maTK} className="hover:bg-gold-wash/40">
                  <td className="td font-semibold text-ink">{t.tenDangNhap}</td>
                  <td className="td">{t.hoTen}</td>
                  <td className="td">{ROLE[t.vaiTro]}</td>
                  <td className="td num text-muted">{t.maNV ? `NV #${t.maNV}` : t.maHV ? `HV #${t.maHV}` : "—"}</td>
                  <td className="td num text-muted">{t.dangNhapCuoi ?? "Chưa đăng nhập"}</td>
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
        <Modal title="Tạo tài khoản" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="vt">Vai trò</Label>
              <select id="vt" className="field" value={role} onChange={(e) => { setRole(e.target.value as Role); setPt(null); setStaff(null); setHv(null); setTen(""); setErr(null); }}>
                {(Object.keys(ROLE) as Role[]).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
              </select>
            </div>
            {role === "PT" && (
              <Picker<PT> label="Huấn luyện viên" placeholder="Tên hoặc mã PT" value={pt} onChange={setPt} urlFor={(x) => `/api/pt?q=${encodeURIComponent(x)}`}
                getKey={(p) => p.maPT} primary={(p) => p.hoTen} secondary={(p) => `#${p.maPT}`} />
            )}
            {role === "HoiVien" && (
              <Picker<HoiVien> label="Hội viên" placeholder="Tên, SĐT hoặc mã hội viên" value={hv} onChange={setHv} urlFor={(x) => `/api/hoi-vien?q=${encodeURIComponent(x)}`}
                getKey={(h) => h.maHV} primary={(h) => h.hoTen} secondary={(h) => `#${h.maHV}${h.sdt ? " · " + h.sdt : ""}`} />
            )}
            {(role === "LeTan" || role === "NVBH") && (
              <Picker<NhanVienTaiKhoan>
                label={ROLE[role]}
                placeholder="Tên hoặc mã nhân viên"
                value={staff}
                onChange={setStaff}
                urlFor={(x) => `/api/nhan-vien?vaiTro=${role}&q=${encodeURIComponent(x)}`}
                getKey={(employee) => employee.maNV}
                primary={(employee) => employee.hoTen}
                secondary={(employee) => `#${employee.maNV} · CN${employee.maCN}`}
              />
            )}
            {role === "QuanLy" && <div><Label htmlFor="ht">Họ tên</Label><input id="ht" className="field" value={hoTen} onChange={(e) => setHoTen(e.target.value)} /></div>}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tdn">Tên đăng nhập cơ sở</Label>
                <input id="tdn" className="field" placeholder={defaultTen || "bắt buộc"} value={ten} onChange={(e) => setTen(e.target.value.toLowerCase())} />
                <p className="mt-1 text-xs text-muted">Username: {(ten || defaultTen || "tên") + "@" + ROLE_SUFFIX[role]}</p>
              </div>
              <div>
                <Label htmlFor="mk">Mật khẩu</Label>
                <input id="mk" className="field" placeholder="để trống = tự tạo" value={mk} onChange={(e) => setMk(e.target.value)} />
              </div>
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
