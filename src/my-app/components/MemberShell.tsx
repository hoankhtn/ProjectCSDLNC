"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import UserBox from "./UserBox";

const TABS = [
  { href: "/hoi-vien", label: "Tổng quan" },
  { href: "/hoi-vien/dat-lich", label: "Đặt lịch PT" },
  { href: "/hoi-vien/lich-hen", label: "Lịch của tôi" },
];

export default function MemberShell({ user, children }: { user: { hoTen: string; tenDangNhap: string }; children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b-[3px] border-gold-bright bg-paper">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/hoi-vien" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-ink text-lg font-black text-gold-bright">F</span>
            <span className="text-lg font-extrabold tracking-tight text-ink">FitLife Hub</span>
          </Link>
          <UserBox {...user} vaiTro="HoiVien" dark={false} />
        </div>
        <nav className="mx-auto flex max-w-4xl gap-1 px-3" aria-label="Menu hội viên">
          {TABS.map((t) => {
            const active = t.href === "/hoi-vien" ? path === t.href : path.startsWith(t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
                className={`border-b-[3px] px-4 py-2 text-sm font-semibold ${active ? "-mb-[3px] border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                {t.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
