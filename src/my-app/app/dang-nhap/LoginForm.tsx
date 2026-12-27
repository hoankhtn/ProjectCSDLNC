"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, useApi } from "@/lib/client";
import { Alert } from "@/components/ui";
import Link from "next/link";
import AuthFrame from "@/components/AuthFrame";

export default function LoginForm() {
  const router = useRouter();
  const { data: sys } = useApi<{ mode: "demo" | "sqlserver" }>("/api/he-thong");
  const [ten, setTen] = useState("");
  const [mk, setMk] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ home: string }>("/api/auth/dang-nhap", { method: "POST", json: { tenDangNhap: ten, matKhau: mk } });
      router.replace(r.home);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthFrame mode="login">
      <div className="auth-heading">
        <span className="auth-kicker">TÀI KHOẢN FITLIFE HUB</span>
        <h2>Đăng nhập</h2>
        <p className="auth-intro">Chào mừng bạn quay trở lại!</p>
      </div>
      <form onSubmit={submit} className="auth-form" noValidate>
        <div className="auth-field">
          <label htmlFor="u">Tên đăng nhập</label>
          <input id="u" autoComplete="username" placeholder="ví dụ: hv1@HV" value={ten} onChange={(e) => setTen(e.target.value)} />
          <p className="auth-hint">Nhập đầy đủ hậu tố vai trò, ví dụ @HV hoặc @HLV.</p>
        </div>
        <div className="auth-field">
          <label htmlFor="p">Mật khẩu</label>
          <input id="p" type="password" autoComplete="current-password" placeholder="Nhập mật khẩu của bạn" value={mk} onChange={(e) => setMk(e.target.value)} />
        </div>
        {err && <Alert kind="err">{err}</Alert>}
        <button className="auth-primary" disabled={busy || !ten || !mk}>{busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
        <div className="auth-divider">hoặc</div>
        <p className="auth-bottom-link">Chưa có tài khoản hội viên? <Link href="/dang-ky">Đăng ký ngay</Link></p>

        {sys?.mode === "demo" && (
          <div className="auth-demo">
            <b>Chế độ demo · Mật khẩu chung: <code>Demo@12345</code></b>
            <div className="auth-demo-list">
              {[
                { username: "quanly@QLCN", label: "Quản lý" },
                { username: "pt101@HLV", label: "Huấn luyện viên" },
                { username: "hv1@HV", label: "Hội viên" },
                { username: "letan201@LT", label: "Lễ tân" },
                { username: "nvbh202@NVBH", label: "Nhân viên bán hàng" },
              ].map(({ username, label }) => (
                <button key={username} type="button" onClick={() => { setTen(username); setMk("Demo@12345"); }}>{label}: {username}</button>
              ))}
            </div>
          </div>
        )}
      </form>
    </AuthFrame>
  );
}
