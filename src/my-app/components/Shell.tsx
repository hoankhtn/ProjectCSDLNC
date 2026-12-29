"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useApi } from "@/lib/client";
import type { Role } from "@/lib/types";
import UserBox from "./UserBox";

const I = (d: string) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const ICON = {
  home: I("M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10"),
  chart: I("M3 3v18h18M7 16v-4M12 16V8M17 16v-6"),
  pie: I("M21 12A9 9 0 1112 3v9h9zM14 2.5A9 9 0 0121.5 10H14V2.5z"),
  cal: I("M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM9 14l2 2 4-4"),
  qr: I("M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"),
  cash: I("M2 6h20v12H2zM12 10a2 2 0 100 4 2 2 0 000-4zM6 12h.01M18 12h.01"),
  star: I("M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7l3-7z"),
  box: I("M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"),
  wh: I("M3 9l9-6 9 6v11a1 1 0 01-1 1H4a1 1 0 01-1-1V9zM9 21v-8h6v8"),
  clock: I("M12 7v5l3 2M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5"),
  warn: I("M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"),
  users: I("M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"),
  id: I("M3 5h18v14H3zM7 15c0-2 2-3 4-3s4 1 4 3M11 10a2 2 0 100-4 2 2 0 000 4zM17 9h2M17 13h2"),
  log: I("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2 2 2 0 00-2-2h-2a2 2 0 00-2 2M9 12h6M9 16h6"),
  bld: I("M4 21V5a2 2 0 012-2h8a2 2 0 012 2v16M16 11h2a2 2 0 012 2v8M9 7h2M9 11h2M9 15h2M2 21h20"),
  wallet: I("M3 7a2 2 0 012-2h14v4h2v6h-2v4H5a2 2 0 01-2-2V7zM16 12h.01"),
};

type Item = { href: string; label: string; icon: keyof typeof ICON; roles?: Role[]; exact?: boolean };

const COMPANY_ITEMS: Item[] = [
  { href: "/cong-ty", label: "Tổng quan & Doanh thu", icon: "chart", exact: true },
  { href: "/cong-ty/phan-tich", label: "Top gói 6T & Hạng HV", icon: "pie" },
  { href: "/cong-ty/nhan-su", label: "Nhân sự & Hoa hồng", icon: "id" },
  { href: "/cong-ty/chi-nhanh", label: "Quản lý chi nhánh", icon: "bld" },
  { href: "/cong-ty/goi-dich-vu", label: "Danh mục gói dịch vụ", icon: "box" },
  { href: "/cong-ty/hoi-vien", label: "Quản lý hội viên", icon: "users" },
  { href: "/cong-ty/san-pham", label: "Quản lý sản phẩm", icon: "box" },
  { href: "/cong-ty/tai-khoan", label: "Tài khoản (6 vai trò)", icon: "users" },
  { href: "/cong-ty/nhat-ky", label: "Nhật ký thao tác", icon: "log" },
  { href: "/chi-nhanh", label: "Xem cấp Chi nhánh →", icon: "bld" },
];

const BRANCH_ITEMS: Item[] = [
  { href: "/chi-nhanh", label: "Tổng quan chi nhánh", icon: "home", exact: true },
  { href: "/chi-nhanh/check-in", label: "Check-in / Khung giờ", icon: "qr", roles: ["BanGiamDoc", "QuanLyCN", "LeTan"] },
  { href: "/chi-nhanh/dat-lich", label: "Đặt lịch PT 1-1", icon: "cal", roles: ["BanGiamDoc", "QuanLyCN", "LeTan"] },
  { href: "/chi-nhanh/thanh-toan", label: "Thanh toán & Hóa đơn", icon: "cash", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/doanh-thu", label: "Doanh thu chi nhánh", icon: "chart", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/ban-chay", label: "Bán chạy nhất", icon: "star", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/ton-kho", label: "Tồn kho sản phẩm", icon: "wh", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/lich-su", label: "Lịch sử PT & hủy lịch", icon: "clock", roles: ["BanGiamDoc", "QuanLyCN", "LeTan"] },
  { href: "/chi-nhanh/hieu-suat-pt", label: "Hiệu suất HLV (PT)", icon: "star", roles: ["BanGiamDoc", "QuanLyCN"] },
  { href: "/chi-nhanh/sap-het-han", label: "Sắp hết hạn & Vắng mặt", icon: "warn", roles: ["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang"] },
  { href: "/chi-nhanh/goi-dich-vu", label: "Gói & Dịch vụ tại CN", icon: "box", roles: ["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang"] },
  { href: "/cong-ty", label: "← Về cấp Công ty", icon: "bld", roles: ["BanGiamDoc"] },
];

const PT_ITEMS: Item[] = [
  { href: "/pt", label: "Lịch dạy của tôi", icon: "cal", exact: true },
  { href: "/pt/lich-su", label: "Lịch sử buổi tập", icon: "clock" },
  { href: "/pt/luong-hoa-hong", label: "Lương & Hoa hồng", icon: "wallet" },
];

const PORTAL_META = {
  congty: { sub: "Cấp Công ty / Ban giám đốc", items: COMPANY_ITEMS },
  chinhanh: { sub: "Cấp Chi nhánh", items: BRANCH_ITEMS },
  pt: { sub: "Cổng Huấn luyện viên", items: PT_ITEMS },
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
  portal: "congty" | "chinhanh" | "pt";
  user: { hoTen: string; tenDangNhap: string; vaiTro: Role; tenCN?: string | null };
  children: React.ReactNode;
}) {
  const cfg = PORTAL_META[portal];
  const items = cfg.items.filter((it) => !it.roles || it.roles.includes(user.vaiTro));
  const path = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === path;
  const setOpen = (v: boolean) => setOpenPath(v ? path : null);
  const { data: sys } = useApi<{ mode: "demo" | "sqlserver" }>("/api/he-thong");

  const nav = (
    <nav className="mt-7 flex flex-col gap-0.5 overflow-y-auto pr-1" aria-label="Chức năng">
      {items.map((n) => {
        const active = n.exact ? path === n.href : path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-md border-l-[3px] px-3 py-2 text-[0.86rem] font-medium transition-colors ${
              active ? "border-gold-bright bg-white/10 text-gold-bright" : "border-transparent text-white/75 hover:bg-white/5 hover:text-white"
            }`}>
            {ICON[n.icon]}
            <span className="truncate">{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
  const bottom = (
    <div className="mt-auto space-y-3 pt-4">
      {sys?.mode === "demo" && <div className="rounded-md border border-gold-bright/40 px-3 py-2 text-[11px] text-gold-bright">Chế độ demo (12 CN · dữ liệu mẫu)</div>}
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
        <button className="rounded-md border border-white/20 p-2 text-white" onClick={() => setOpen(true)} aria-label="Mở menu">{I("M4 6h16M4 12h16M4 18h16")}</button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal>
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="pop absolute left-0 top-0 flex h-full w-72 flex-col bg-black p-5"><Brand sub={cfg.sub} />{nav}{bottom}</div>
        </div>
      )}
      <main className="min-w-0 bg-wash px-4 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  );
}
