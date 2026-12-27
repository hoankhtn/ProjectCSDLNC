"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "./ToastProvider";

const NAV = [
  ["/ban-hang", "Trang chủ"],
  ["/ban-hang/don-dat-truoc", "Đơn đặt trước"],
  ["/ban-hang/hoa-don", "Hóa đơn đã lập"],
  ["/ban-hang/san-pham", "Sản phẩm"],
  ["/ban-hang/ton-kho", "Tồn kho chi nhánh"],
  ["/ban-hang/hoi-vien", "Tra cứu hội viên"],
] as const;

export function Sidebar({ hoTen, chucVu }: { hoTen: string; chucVu: string }) {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M6 7v10M18 7v10M6 12h12M2.5 9.5v5M21.5 9.5v5" />
          </svg>
        </span>
        FitLife Hub
      </div>
      <nav className="nav">
        {NAV.map(([href, label]) => {
          const active = href === "/ban-hang" ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={active ? "active" : undefined}>
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="userbox">
        <div className="u-name">{hoTen}</div>
        <div className="u-role">{chucVu}</div>
        <Link href="/" className="logout" onClick={() => toast("Đã đăng xuất (bản mô phỏng, chưa có màn hình đăng nhập).")}>
          Đăng xuất
        </Link>
      </div>
    </aside>
  );
}
