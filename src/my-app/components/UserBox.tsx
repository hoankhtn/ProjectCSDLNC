"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Alert, Label, Modal } from "./ui";
import { useToast } from "./ToastProvider";

const ROLE_LABEL = {
  QuanLy: "Quản lý chi nhánh",
  PT: "Huấn luyện viên",
  HoiVien: "Hội viên",
  LeTan: "Lễ tân",
  NVBH: "Nhân viên bán hàng",
} as const;

export default function UserBox({ hoTen, tenDangNhap, vaiTro, dark = true }: { hoTen: string; tenDangNhap: string; vaiTro: keyof typeof ROLE_LABEL; dark?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pw, setPw] = useState(false);
  const [cu, setCu] = useState("");
  const [moi, setMoi] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function logout() {
    await api("/api/auth/dang-xuat", { method: "POST" }).catch(() => {});
    router.replace("/dang-nhap");
    router.refresh();
  }
  async function changePw() {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/auth/doi-mat-khau", { method: "POST", json: { matKhauCu: cu, matKhauMoi: moi } });
      toast("ok", "Đã đổi mật khẩu.");
      setPw(false);
      setCu("");
      setMoi("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const text = dark ? "text-white" : "text-ink";
  const sub = dark ? "text-white/60" : "text-muted";
  return (
    <>
      <div className={dark ? "rounded-md border border-white/10 p-3" : "flex items-center gap-3"}>
        <div className="min-w-0 leading-tight">
          <div className={`truncate text-sm font-bold ${text}`}>{hoTen}</div>
          <div className={`truncate text-xs ${sub}`}>{ROLE_LABEL[vaiTro]} · {tenDangNhap}</div>
        </div>
        <div className={`grid grid-cols-1 gap-2 ${dark ? "mt-3" : ""}`}>
          <button
            type="button"
            className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-bright ${
              dark
                ? "border-gold-bright/40 bg-gold-bright/10 text-gold-bright hover:bg-gold-bright hover:text-ink"
                : "border-gold/40 bg-gold-wash text-gold-deep hover:bg-gold-bright hover:text-ink"
            }`}
            onClick={() => setPw(true)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" />
            </svg>
            <span className="truncate">Đổi mật khẩu</span>
          </button>
          <button
            type="button"
            className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-bright ${
              dark
                ? "border-white/15 bg-white/5 text-white/80 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
                : "border-line bg-paper text-muted hover:border-danger/40 hover:bg-danger-wash hover:text-danger"
            }`}
            onClick={logout}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
      {pw && (
        <Modal title="Đổi mật khẩu" onClose={() => setPw(false)}>
          <div className="space-y-4">
            <div><Label htmlFor="mk-cu">Mật khẩu hiện tại</Label><input id="mk-cu" type="password" autoComplete="current-password" className="field" value={cu} onChange={(e) => setCu(e.target.value)} /></div>
            <div>
              <Label htmlFor="mk-moi">Mật khẩu mới</Label>
              <input id="mk-moi" type="password" autoComplete="new-password" className="field" value={moi} onChange={(e) => setMoi(e.target.value)} />
              <p className="mt-1 text-xs text-muted">Tối thiểu 8 ký tự, gồm cả chữ và số.</p>
            </div>
            {err && <Alert kind="err">{err}</Alert>}
            <div className="flex justify-end gap-2">
              <button className="btn btn-line" onClick={() => setPw(false)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy || !cu || !moi} onClick={changePw}>{busy ? "Đang lưu…" : "Đổi mật khẩu"}</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
