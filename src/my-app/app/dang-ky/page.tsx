"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Alert } from "@/components/ui";
import { ROLE_SUFFIX } from "@/lib/usernames";
import AuthFrame from "@/components/AuthFrame";

export default function RegistrationPage() {
  const router = useRouter();
  const [hoTen, setHoTen] = useState("");
  const [sdt, setSdt] = useState("");
  const [email, setEmail] = useState("");
  const [tenDangNhap, setTenDangNhap] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [xacNhan, setXacNhan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (matKhau !== xacNhan) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ home: string }>("/api/auth/dang-ky", {
        method: "POST",
        json: { hoTen, sdt, email, tenDangNhap, matKhau },
      });
      router.replace(result.home);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthFrame mode="register">
      <div className="auth-heading">
        <span className="auth-kicker">THÀNH VIÊN MỚI</span>
        <h2>Đăng ký hội viên</h2>
        <p className="auth-intro">Tạo tài khoản để theo dõi gói tập và đặt lịch PT.</p>
      </div>
      <form onSubmit={submit} className="auth-form" noValidate>
        <div className="auth-field">
          <label htmlFor="reg-name">Họ và tên</label>
          <input id="reg-name" autoComplete="name" required maxLength={100} placeholder="Nguyễn Minh Anh" value={hoTen} onChange={(e) => setHoTen(e.target.value)} />
        </div>
        <div className="auth-form-row">
          <div className="auth-field">
            <label htmlFor="reg-phone">Số điện thoại</label>
            <input id="reg-phone" type="tel" autoComplete="tel" required maxLength={15} placeholder="0901 234 567" value={sdt} onChange={(e) => setSdt(e.target.value)} />
          </div>
          <div className="auth-field">
            <label htmlFor="reg-email">Email <span className="auth-optional">(không bắt buộc)</span></label>
            <input id="reg-email" type="email" autoComplete="email" placeholder="ban@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="reg-username">Tên đăng nhập</label>
          <div className="auth-username">
            <input id="reg-username" autoComplete="username" required minLength={3} maxLength={45} placeholder="ten_dang_nhap" value={tenDangNhap} onChange={(e) => setTenDangNhap(e.target.value.toLowerCase())} />
            <span>@{ROLE_SUFFIX.HoiVien}</span>
          </div>
          <p className="auth-hint">Username hội viên sẽ được thêm hậu tố @HV tự động.</p>
        </div>
        <div className="auth-form-row">
          <div className="auth-field">
            <label htmlFor="reg-password">Mật khẩu</label>
            <input id="reg-password" type="password" autoComplete="new-password" required minLength={8} placeholder="Tối thiểu 8 ký tự" value={matKhau} onChange={(e) => setMatKhau(e.target.value)} />
          </div>
          <div className="auth-field">
            <label htmlFor="reg-confirm">Nhập lại mật khẩu</label>
            <input id="reg-confirm" type="password" autoComplete="new-password" required placeholder="Nhập lại mật khẩu" value={xacNhan} onChange={(e) => setXacNhan(e.target.value)} />
          </div>
        </div>
        <p className="auth-hint auth-password-hint">Mật khẩu cần tối thiểu 8 ký tự, gồm chữ và số.</p>
        {error && <Alert kind="err">{error}</Alert>}
        <button className="auth-primary" disabled={busy || !hoTen || !sdt || !tenDangNhap || !matKhau || !xacNhan}>
          {busy ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        </button>
        <p className="auth-bottom-link">Đã có tài khoản? <Link href="/dang-nhap">Đăng nhập</Link></p>
      </form>
    </AuthFrame>
  );
}
