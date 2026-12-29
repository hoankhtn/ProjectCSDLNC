"use client";
import { useState } from "react";
import { useApi, useDebounced } from "@/lib/client";
import type { NhatKy } from "@/lib/types";
import { ROLE_LABEL_MAP } from "@/lib/util";
import { Alert, Empty, PageHead } from "@/components/ui";

const ACTIONS: Record<string, string> = {
  DANG_NHAP: "Đăng nhập", DANG_NHAP_THAT_BAI: "Đăng nhập thất bại", DANG_XUAT: "Đăng xuất", DOI_MAT_KHAU: "Đổi mật khẩu",
  CHECK_IN: "Check-in cổng", CHECK_OUT: "Check-out cổng",
  DAT_LICH_PT: "Đặt lịch PT", HUY_LICH_PT: "Hủy lịch PT", HOAN_THANH_LICH_PT: "Hoàn thành buổi PT", DANH_GIA_PT: "Đánh giá PT",
  THANH_TOAN_GOI: "Thanh toán gói tập", BAN_SAN_PHAM: "Bán sản phẩm bán lẻ", DIEU_CHINH_TON_KHO: "Điều chỉnh tồn kho",
  DOI_SOAT_LOYALTY: "Đối soát Loyalty đêm",
  DIEU_CHUYEN_NV: "Điều chuyển nhân sự", CAP_NHAT_LUONG: "Cập nhật lương", TINH_LUONG_THANG: "Tính lương tháng",
  TAO_GOI: "Tạo gói", SUA_GOI: "Sửa gói", BAT_DICH_VU_CN: "Bật dịch vụ CN", TAT_DICH_VU_CN: "Tắt dịch vụ CN",
  TAO_TAI_KHOAN: "Tạo tài khoản", DAT_LAI_MAT_KHAU: "Đặt lại mật khẩu", KHOA_TAI_KHOAN: "Khóa tài khoản", MO_TAI_KHOAN: "Mở khóa tài khoản",
};

export default function NhatKyPage() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [hd, setHd] = useState("");
  const { data, loading, error } = useApi<NhatKy[]>(`/api/nhat-ky?${new URLSearchParams({ ...(dq ? { q: dq } : {}), ...(hd ? { hanhDong: hd } : {}) })}`);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title="Nhật ký thao tác" sub="200 thao tác gần nhất trên toàn hệ thống: ai làm gì, lúc nào, từ địa chỉ IP nào." />
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <input className="field max-w-64" placeholder="Tìm người dùng, nội dung…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="field w-64" value={hd} onChange={(e) => setHd(e.target.value)}>
            <option value="">Mọi hành động</option>
            {Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        {error && <div className="p-4"><Alert kind="err">{error}</Alert></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr><th className="th">Thời gian</th><th className="th">Người dùng</th><th className="th">Hành động</th><th className="th">Đối tượng</th><th className="th">Chi tiết</th><th className="th">IP</th></tr></thead>
            <tbody>
              {data?.map((n) => (
                <tr key={n.maNK} className="hover:bg-gold-wash/40">
                  <td className="td whitespace-nowrap text-xs text-muted num">{n.thoiGian}</td>
                  <td className="td">{n.tenDangNhap ?? "—"}<div className="text-xs text-muted">{n.vaiTro ? (ROLE_LABEL_MAP[n.vaiTro] ?? n.vaiTro) : ""}</div></td>
                  <td className="td font-semibold"><span className={n.hanhDong === "DANG_NHAP_THAT_BAI" ? "text-danger" : "text-ink"}>{ACTIONS[n.hanhDong] ?? n.hanhDong}</span></td>
                  <td className="td text-xs text-muted">{n.doiTuong ? `${n.doiTuong} #${n.maDoiTuong ?? ""}` : "—"}</td>
                  <td className="td max-w-xs truncate text-xs" title={n.chiTiet ?? ""}>{n.chiTiet}</td>
                  <td className="td text-xs text-muted num">{n.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && data?.length === 0 && <Empty>Chưa có thao tác nào.</Empty>}
      </section>
    </div>
  );
}
