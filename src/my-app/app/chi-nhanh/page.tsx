"use client";
import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useApi } from "@/lib/client";
import { useBranch, BranchBar } from "@/components/BranchContext";
import type { Role, TongQuan } from "@/lib/types";
import { fmtCompactMoney, todayLocal } from "@/lib/util";
import { Alert, PageHead } from "@/components/ui";

const LINKS: { href: string; t: string; d: string; badge: string; roles: Role[] }[] = [
  { href: "/chi-nhanh/check-in", t: "Check-in cổng & Khung giờ", d: "Quét mã hội viên qua sp_CheckIn_HoiVien (< 50ms) và biểu đồ lượt vào theo giờ.", badge: "P1 · P3", roles: ["BanGiamDoc", "QuanLyCN", "LeTan"] },
  { href: "/chi-nhanh/dat-lich", t: "Đặt lịch PT 1-1", d: "Đặt lịch chống Overbooking 3 lớp, hỗ trợ test 2 request đồng thời.", badge: "P2", roles: ["BanGiamDoc", "QuanLyCN", "LeTan"] },
  { href: "/chi-nhanh/thanh-toan", t: "Thanh toán gói & Bán lẻ", d: "Cập nhật gia tăng Loyalty (1đ = 100.000₫), nâng hạng tức thì, trừ tồn kho.", badge: "P4", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/doanh-thu", t: "Doanh thu ngày / tháng / quý / năm", d: "Đọc từ TH_DOANH_THU_NGAY và đối soát tốc độ với bảng gốc HOA_DON.", badge: "P3", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/ban-chay", t: "Gói tập & Sản phẩm bán chạy", d: "Xếp hạng các gói dịch vụ và mặt hàng bán lẻ doanh thu cao nhất tại chi nhánh.", badge: "Chi nhánh", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/ton-kho", t: "Tồn kho sản phẩm", d: "Theo dõi thực phẩm bổ sung/phụ kiện sắp hết hàng và nhập/xuất kho.", badge: "Chi nhánh", roles: ["BanGiamDoc", "QuanLyCN", "BanHang"] },
  { href: "/chi-nhanh/lich-su", t: "Lịch sử PT & Hủy / Hoàn thành", d: "Tra cứu lịch tập PT tại chi nhánh theo hội viên hoặc HLV.", badge: "Chi nhánh", roles: ["BanGiamDoc", "QuanLyCN", "LeTan"] },
  { href: "/chi-nhanh/hieu-suat-pt", t: "Hiệu suất HLV (PT)", d: "Số buổi dạy đúng chi nhánh lịch sử, hoa hồng và điểm đánh giá từ hội viên.", badge: "P5", roles: ["BanGiamDoc", "QuanLyCN"] },
  { href: "/chi-nhanh/sap-het-han", t: "Hội viên sắp hết hạn & Vắng mặt", d: "Danh sách gói sắp hết hạn (Filtered Index) và hội viên lâu ngày chưa quay lại.", badge: "Chi nhánh", roles: ["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang"] },
  { href: "/chi-nhanh/goi-dich-vu", t: "Gói & Dịch vụ tại chi nhánh", d: "Kiểm tra dịch vụ cung cấp tại chi nhánh và các gói đủ điều kiện bán.", badge: "Chi nhánh", roles: ["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang"] },
];

function Content() {
  const sp = useSearchParams();
  const { user, maCN, setMaCN, tenCN, canSwitchBranch } = useBranch();
  const qCn = Number(sp.get("maCN"));
  useEffect(() => {
    if (canSwitchBranch && Number.isInteger(qCn) && qCn > 0) setMaCN(qCn);
  }, [canSwitchBranch, qCn, setMaCN]);

  const { data, error } = useApi<TongQuan>(`/api/tong-quan?ngay=${todayLocal()}&maCN=${maCN}`);
  const allowedLinks = LINKS.filter((l) => l.roles.includes(user.vaiTro));

  return (
    <div className="mx-auto max-w-6xl">
      <BranchBar />
      <PageHead title={tenCN} sub="Cổng vận hành Cấp Chi nhánh — tích hợp đầy đủ truy vấn gợi ý và giải pháp cho 5 vấn đề thực tế." />
      {error && <div className="mb-4"><Alert kind="err">{error}</Alert></div>}

      <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel bg-ink p-5 text-white">
          <div className="text-xs text-white/65">Doanh thu tháng này</div>
          <div className="mt-2 text-2xl font-black text-gold-bright num">{data?.tongDoanhThuThang !== undefined ? fmtCompactMoney(data.tongDoanhThuThang) : "—"}</div>
          <div className="mt-1 text-xs text-white/65">TH_DOANH_THU_NGAY</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="text-xs text-muted">Lượt check-in hôm nay</div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">{data?.luotCheckInHomNay ?? "—"}</div>
          <div className="mt-1 text-xs text-muted">Khung cao điểm 17h–20h</div>
        </div>
        <div className="panel border-t-[3px] border-t-gold-bright p-5">
          <div className="text-xs text-muted">Lịch PT sắp tới</div>
          <div className="mt-2 text-2xl font-extrabold text-ink num">{data?.lichSapToi ?? "—"}</div>
          <div className="mt-1 text-xs text-muted">Sắp hết hạn 7N: {data?.sapHetHan7Ngay ?? "—"}</div>
        </div>
        <div className="panel border-t-[3px] border-t-danger p-5">
          <div className="text-xs text-muted">Sản phẩm dưới mức tồn tối thiểu</div>
          <div className="mt-2 text-2xl font-extrabold text-danger num">{data?.sanPhamSapHet ?? "—"}</div>
          <div className="mt-1 text-xs text-muted">Cần nhập thêm hàng</div>
        </div>
      </div>

      <h2 className="mb-3 text-sm font-bold text-ink">Nghiệp vụ chi nhánh</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {allowedLinks.map((l) => (
          <Link key={l.href} href={l.href} className="panel p-4 transition-colors hover:border-gold hover:bg-gold-wash/50">
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-ink">{l.t}</div>
              <span className="shrink-0 rounded bg-gold-wash px-2 py-0.5 text-[10px] font-bold text-gold-deep">{l.badge}</span>
            </div>
            <p className="mt-1.5 text-xs text-muted">{l.d}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function BranchHomePage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  );
}
