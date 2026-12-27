import { Bell, Dumbbell } from "lucide-react";
import Link from "next/link";

export function Header() {
  return (
    <header className="top-header">
      <Link className="branch-brand" href="/quan-ly" aria-label="FitLife Hub - Trang chủ">
        <span className="brand-mark"><Dumbbell size={23} strokeWidth={2.6} /></span>
        <span>FitLife <b>Hub</b></span>
      </Link>
      <div className="header-actions">
        <button className="notification-button" type="button" aria-label="Thông báo">
          <Bell size={19} /><i />
        </button>
        <button className="header-avatar" type="button" aria-label="Tài khoản quản lý">QL</button>
      </div>
    </header>
  );
}
