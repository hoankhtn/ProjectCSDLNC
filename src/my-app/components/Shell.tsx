"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useApi } from "@/lib/client";
import UserBox from "./UserBox";
import type { Role } from "@/lib/types";

const I = (d: string) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const ICON = {
  home: I("M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10"),
  cal: I("M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM9 14l2 2 4-4"),
  box: I("M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"),
  clock: I("M12 7v5l3 2M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5"),
  warn: I("M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"),
  users: I("M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"),
  log: I("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2 2 2 0 00-2-2h-2a2 2 0 00-2 2M9 12h6M9 16h6"),
  branch: I("M4 21V5a2 2 0 012-2h12a2 2 0 012 2v16M2 21h20M9 7h1M14 7h1M9 11h1M14 11h1M10 21v-5h4v5"),
  sales: I("M3 4h18l-2 8H5L3 4zM5 12l1 8h12l1-8M9 20v-4h6v4"),
};

type Item = { href: string; label: string; icon: keyof typeof ICON };
const PORTALS: Record<"quanly" | "pt", { title: string; sub: string; items: Item[] }> = {
  quanly: {
    title: "FitLife Hub", sub: "Cổng quản lý",
    items: [
      { href: "/quan-ly", label: "Tổng quan", icon: "home" },
      { href: "/quan-ly/dat-lich", label: "Đặt lịch PT 1-1", icon: "cal" },
      { href: "/quan-ly/goi-dich-vu", label: "Gói dịch vụ", icon: "box" },
      { href: "/quan-ly/chi-nhanh", label: "Chi nhánh", icon: "branch" },
      { href: "/ban-hang", label: "Bán hàng", icon: "sales" },
      { href: "/quan-ly/lich-su", label: "Lịch sử & hủy lịch", icon: "clock" },
      { href: "/quan-ly/sap-het-han", label: "Sắp hết hạn", icon: "warn" },
      { href: "/quan-ly/tai-khoan", label: "Tài khoản", icon: "users" },
      { href: "/quan-ly/nhat-ky", label: "Nhật ký thao tác", icon: "log" },
    ],
  },
  pt: {
    title: "FitLife Hub", sub: "Cổng huấn luyện viên",
    items: [
      { href: "/pt", label: "Lịch của tôi", icon: "cal" },
      { href: "/pt/lich-su", label: "Lịch sử buổi tập", icon: "clock" },
    ],
  },
};

function Brand({ sub }: { sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-md bg-gold-bright text-lg font-black text-ink">F</span>
      <span className="leading-tight">
        <span className="block text-[1.05rem] font-extrabold tracking-tight text-white">FitLife Hub</span>
        <span className="block text-xs text-gold-bright">{sub}</span>
      </span>
    </div>
  );
}

export default function StaffShell({ portal, user, children }: {
  portal: "quanly" | "pt"; user: { hoTen: string; tenDangNhap: string; vaiTro: Role }; children: React.ReactNode;
}) {
  const cfg = PORTALS[portal];
  const path = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const open = openForPath === path;
  const { data: sys } = useApi<{ mode: "demo" | "sqlserver" }>("/api/he-thong");

  const nav = (
    <nav className="staff-nav mt-8 flex flex-col gap-1" aria-label="Chức năng">
      {cfg.items.map((n) => {
        const active = n.href === cfg.items[0].href ? path === n.href : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "border-gold-bright bg-white/10"
                : "border-transparent"
            }`}
          >
            {ICON[n.icon]}{n.label}
          </Link>
        );
      })}
    </nav>
  );
  const bottom = (
    <div className="mt-auto space-y-3">
      {sys?.mode === "demo" && <div className="rounded-md border border-gold-bright/40 px-3 py-2 text-xs text-gold-bright">Chế độ demo (dữ liệu mẫu)</div>}
      <UserBox {...user} />
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-black p-5 lg:flex">
        <Brand sub={cfg.sub} />{nav}{bottom}
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-black px-4 py-3 lg:hidden">
        <Brand sub={cfg.sub} />
        <button className="rounded-md border border-white/20 p-2 text-white" onClick={() => setOpenForPath(path)} aria-label="Mở menu">{I("M4 6h16M4 12h16M4 18h16")}</button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal>
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpenForPath(null)} />
          <div className="pop absolute left-0 top-0 flex h-full w-72 flex-col bg-black p-5"><Brand sub={cfg.sub} />{nav}{bottom}</div>
        </div>
      )}
      <main className="min-w-0 bg-wash px-4 py-6 sm:px-8 sm:py-9">{children}</main>
    </div>
  );
}
