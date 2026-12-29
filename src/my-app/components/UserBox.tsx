"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { ROLE_LABEL_MAP } from "@/lib/util";
import type { Role } from "@/lib/types";
import { Alert, Label, Modal } from "./ui";
import { useToast } from "./toast";

export default function UserBox({ hoTen, tenDangNhap, vaiTro, tenCN, dark = true }: {
  hoTen: string; tenDangNhap: string; vaiTro: Role; tenCN?: string | null; dark?: boolean;
}) {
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
  const sub = dark ? "text-white/65" : "text-muted";
  return (
    <>
      <div className={dark ? "rounded-md border border-white/10 p-3" : "flex items-center gap-3"}>
        <div className="min-w-0 leading-tight">
          <div className={`truncate text-sm font-bold ${text}`}>{hoTen}</div>
          <div className={`truncate text-xs ${sub}`}>{ROLE_LABEL_MAP[vaiTro] ?? vaiTro} · {tenDangNhap}</div>
          {tenCN && <div className={`mt-0.5 truncate text-[11px] ${dark ? "text-gold-bright/90" : "text-gold-deep"}`}>{tenCN}</div>}
        </div>
        <div className={`flex gap-2 ${dark ? "mt-2" : ""}`}>
          <button className={`text-xs font-semibold underline ${dark ? "text-gold-bright" : "text-gold-deep"}`} onClick={() => setPw(true)}>Đổi mật khẩu</button>
          <button className={`text-xs font-semibold underline ${dark ? "text-white/80" : "text-muted"}`} onClick={logout}>Đăng xuất</button>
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
