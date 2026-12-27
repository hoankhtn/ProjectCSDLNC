import { Suspense } from "react";
import { connection } from "next/server";
import { Sidebar } from "@/components/Sidebar";
import { requirePage } from "@/lib/auth";
import { getMe } from "@/lib/server/sales";

// Phần lấy dữ liệu từ SQL Server nằm trong Suspense để chạy được cả khi bật `cacheComponents`.
// `connection()` báo cho Next biết các trang này luôn render theo từng yêu cầu (không prerender lúc build).
async function SalesShell({ children }: { children: React.ReactNode }) {
  await connection();
  const me = await getMe();
  return (
    <div className="app">
      <Sidebar hoTen={me.hoTen} chucVu={me.chucVu} />
      <main>{children}</main>
    </div>
  );
}

export default async function SalesLayout({ children }: { children: React.ReactNode }) {
  await requirePage(["QuanLy", "NVBH"]);
  return (
    <Suspense
      fallback={
        <div className="app">
          <aside className="sidebar" />
          <main><div className="empty">Đang tải…</div></main>
        </div>
      }
    >
      <SalesShell>{children}</SalesShell>
    </Suspense>
  );
}
