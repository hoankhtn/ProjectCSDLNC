"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "./Toast";

const NAV = [
  ["/", "Trang chủ"],
  ["/don-dat-truoc", "Đơn đặt trước"],
  ["/hoa-don", "Hóa đơn đã lập"],
  ["/san-pham", "Sản phẩm"],
  ["/ton-kho", "Tồn kho chi nhánh"],
  ["/hoi-vien", "Tra cứu hội viên"],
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
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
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
