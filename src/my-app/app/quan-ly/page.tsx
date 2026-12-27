"use client";
import Link from "next/link";
import { useApi } from "@/lib/client";
import type { TongQuan } from "@/lib/types";
import { todayLocal } from "@/lib/util";
import { PageHead } from "@/components/ui";

const LINKS = [
  { href: "/quan-ly/dat-lich", t: "Đặt lịch PT 1-1", d: "Chọn hội viên, PT, khung giờ; cảnh báo overbooking trước khi lưu." },
  { href: "/quan-ly/goi-dich-vu", t: "Gói dịch vụ theo chi nhánh", d: "Gói nào bán được ở chi nhánh nào, thêm/sửa gói, bật tắt dịch vụ." },
  { href: "/quan-ly/lich-su", t: "Lịch sử PT & hủy lịch", d: "Tra cứu buổi tập theo hội viên hoặc PT và hủy lịch chưa đến giờ." },
  { href: "/quan-ly/sap-het-han", t: "Sắp hết hạn trong 7 ngày", d: "Danh sách hội viên cần chăm sóc gia hạn, xuất CSV." },
];

export default function Home() {
  const { data, error } = useApi<TongQuan>(`/api/tong-quan?ngay=${todayLocal()}`);
  const kpi: [string, number | undefined, string][] = [
    ["Chi nhánh", data?.chiNhanh, ""],
    ["Gói đang kinh doanh", data?.goiDangKinhDoanh, "/quan-ly/goi-dich-vu"],
    ["Hội viên còn gói", data?.hoiVienConGoi, ""],
    ["Lịch PT sắp tới", data?.lichSapToi, "/quan-ly/lich-su"],
  ];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title="Tổng quan hệ thống" sub="Theo dõi nhanh hoạt động PT và gói tập của hệ thống chi nhánh." />
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Link href="/quan-ly/sap-het-han" className="group panel flex flex-col justify-between bg-ink p-7 text-white transition-colors hover:border-gold-bright">
          <div>
            <div className="text-sm text-white/70">Cần chú ý trong 7 ngày tới</div>
            <div className="mt-3 text-6xl font-black leading-none text-gold-bright num">{data ? data.sapHetHan7Ngay : "—"}</div>
            <div className="mt-2 text-lg font-semibold">gói tập sắp hết hạn</div>
          </div>
          <div className="mt-8 text-sm font-semibold text-gold-bright group-hover:underline">Xem danh sách hội viên</div>
        </Link>

        <div className="grid grid-cols-2 gap-4">
          {kpi.map(([l, v]) => (
            <div key={l} className="panel border-t-[3px] border-t-gold-bright p-5">
              <div className="text-3xl font-extrabold text-ink num">{v ?? "—"}</div>
              <div className="mt-1 text-sm text-muted">{l}</div>
            </div>
          ))}
        </div>
      </div>

      <h2 className="mb-3 mt-10 text-sm font-bold text-ink">Chức năng</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="panel p-5 transition-colors hover:border-gold hover:bg-gold-wash/50">
            <div className="font-bold text-ink">{l.t}</div>
            <p className="mt-1 text-sm text-muted">{l.d}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
