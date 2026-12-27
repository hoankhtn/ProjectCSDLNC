"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarCheck2,
  CalendarPlus2,
  ChevronRight,
  Clock3,
  Dumbbell,
  LayoutDashboard,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import type { ChiNhanh, Role } from "@/lib/types";
import { useApi } from "@/lib/client";
import UserBox from "./UserBox";

type Portal = "member" | "reception";
type NavItem = { href: string; label: string; icon: "home" | "book" | "history" };

const CONFIG: Record<Portal, { subtitle: string; role: Role; nav: NavItem[] }> = {
  member: {
    subtitle: "Khu vực hội viên",
    role: "HoiVien",
    nav: [
      { href: "/hoi-vien", label: "Tổng quan", icon: "home" },
      { href: "/hoi-vien/dat-lich", label: "Đặt lịch PT", icon: "book" },
      { href: "/hoi-vien/lich-hen", label: "Lịch của tôi", icon: "history" },
    ],
  },
  reception: {
    subtitle: "Khu vực lễ tân",
    role: "LeTan",
    nav: [
      { href: "/le-tan", label: "Tổng quan", icon: "home" },
      { href: "/le-tan/dat-lich", label: "Đặt lịch PT", icon: "book" },
      { href: "/le-tan/lich-su", label: "Lịch hẹn chi nhánh", icon: "history" },
    ],
  },
};

const ICONS = {
  home: LayoutDashboard,
  book: CalendarPlus2,
  history: CalendarCheck2,
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(-2).map((part) => part[0]?.toLocaleUpperCase("vi-VN")).join("") || "FL";
}

export default function PortalShell({
  portal,
  user,
  children,
}: {
  portal: Portal;
  user: { hoTen: string; tenDangNhap: string };
  children: React.ReactNode;
}) {
  const config = CONFIG[portal];
  const path = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: branches } = useApi<ChiNhanh[]>(portal === "reception" ? "/api/chi-nhanh" : null);
  const branch = branches?.[0];
  const current = config.nav.find((item) => item.href === path) ?? config.nav[0];

  const sidebar = (
    <aside className="portal-sidebar">
      <Link href={config.nav[0].href} className="portal-brand" onClick={() => setMobileOpen(false)}>
        <span className="portal-brand-mark"><Dumbbell size={20} strokeWidth={2.5} /></span>
        <span><b>FitLife</b><em> Hub</em><small>{config.subtitle}</small></span>
      </Link>

      <div className="portal-profile">
        <div className="portal-avatar">{initials(user.hoTen)}</div>
        <div className="portal-profile-copy">
          <b>{user.hoTen}</b>
          <span>{portal === "member" ? "Hội viên FitLife" : "Nhân viên lễ tân"}</span>
        </div>
        {portal === "reception" && branch && (
          <div className="portal-branch"><MapPin size={13} />{branch.tenCN}</div>
        )}
      </div>

      <div className="portal-nav-heading">MENU CHÍNH</div>
      <nav className="portal-nav" aria-label="Điều hướng">
        {config.nav.map((item) => {
          const active = item.href === config.nav[0].href ? path === item.href : path.startsWith(item.href);
          const Icon = ICONS[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`portal-nav-link${active ? " active" : ""}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={17} strokeWidth={1.9} />
              <span>{item.label}</span>
              {active && <ChevronRight size={15} className="portal-nav-chevron" />}
            </Link>
          );
        })}
      </nav>

      <div className="portal-sidebar-bottom">
        <div className="portal-support">
          <span className="portal-support-icon"><Clock3 size={16} /></span>
          <span><b>{portal === "member" ? "Cần hỗ trợ?" : "Ca làm việc"}</b><small>{portal === "member" ? "Liên hệ quầy lễ tân" : "Sẵn sàng phục vụ"}</small></span>
        </div>
        <div className="portal-userbox"><UserBox hoTen={user.hoTen} tenDangNhap={user.tenDangNhap} vaiTro={config.role} dark={false} /></div>
      </div>
    </aside>
  );

  return (
    <div className={`portal-layout portal-${portal}`}>
      <div className="portal-desktop-sidebar">{sidebar}</div>
      {mobileOpen && (
        <div className="portal-mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu điều hướng">
          <button className="portal-drawer-backdrop" onClick={() => setMobileOpen(false)} aria-label="Đóng menu" />
          <div className="portal-drawer-panel">
            <button className="portal-drawer-close" onClick={() => setMobileOpen(false)} aria-label="Đóng menu"><X size={19} /></button>
            {sidebar}
          </div>
        </div>
      )}
      <div className="portal-main">
        <header className="portal-topbar">
          <button className="portal-menu-button" onClick={() => setMobileOpen(true)} aria-label="Mở menu"><Menu size={20} /></button>
          <div className="portal-breadcrumb"><span>FitLife Hub</span><ChevronRight size={14} /><b>{current.label}</b></div>
          <div className="portal-top-user">
            <span className="portal-top-user-name">{user.hoTen}</span>
            <span className="portal-top-avatar">{initials(user.hoTen)}</span>
          </div>
        </header>
        <main className="portal-content">{children}</main>
      </div>
    </div>
  );
}
