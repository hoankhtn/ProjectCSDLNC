"use client";

import { useState } from "react";
import { Building2, LogOut, Menu, Plus, X } from "lucide-react";

interface SidebarProps {
  onAdd: () => void;
}

export function Sidebar({ onAdd }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const addBranch = () => {
    setMobileOpen(false);
    onAdd();
  };

  return (
    <>
      <button className="mobile-menu icon-button" type="button" onClick={() => setMobileOpen(true)} aria-label="Mở menu">
        <Menu size={21} />
      </button>
      {mobileOpen && <button className="branch-sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-label="Đóng menu" />}
      <aside className={`branch-sidebar ${mobileOpen ? "branch-sidebar-open" : ""}`}>
        <button className="branch-sidebar-mobile-close icon-button" type="button" onClick={() => setMobileOpen(false)} aria-label="Đóng menu">
          <X size={19} />
        </button>
        <div className="profile-block">
          <span className="profile-avatar">PN</span>
          <div><strong>Phạm Hoàng Nam</strong><span>Quản lý chi nhánh</span></div>
        </div>
        <nav className="side-nav" aria-label="Điều hướng chính">
          <a className="nav-item nav-active" href="#branches">
            <Building2 size={19} /><span>Danh sách chi nhánh</span>
          </a>
          <button className="nav-item" type="button" onClick={addBranch}>
            <Plus size={19} /><span>Thêm chi nhánh mới</span>
          </button>
        </nav>
        <button className="logout-button" type="button" onClick={() => window.alert("Bạn đã đăng xuất khỏi FitLife Hub.")}>
          <LogOut size={18} /><span>Đăng xuất</span>
        </button>
      </aside>
    </>
  );
}
