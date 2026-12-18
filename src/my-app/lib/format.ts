export const nf = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Number(n) || 0);

export const money = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Math.round(Number(n) || 0)) + " ₫";

/** Chuẩn hoá để so khớp không dấu, không phân biệt hoa thường */
export const strip = (s: string | null | undefined) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();

// Ngày giờ từ SQL Server được lưu là giờ địa phương -> chỉ cắt chuỗi ISO, không đổi múi giờ.
export const dmy = (iso?: string | null) =>
  iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
export const hm = (iso?: string | null) => (iso ? iso.slice(11, 16) : "");
export const hdCode = (id: number) => "HD-" + String(id).padStart(4, "0");

export const fmtPhone = (s?: string | null) => {
  const d = String(s ?? "").replace(/\D/g, "");
  return d.length === 10 ? d.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3") : s ?? "";
};

const DAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
/** yyyy-mm-dd -> { day: "Thứ Bảy", text: "12/12/2026" } */
export const dayInfo = (ymd: string) => ({
  day: DAYS[new Date(ymd + "T00:00:00Z").getUTCDay()],
  text: `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`,
});

export const rankClass = (name?: string | null) => {
  const k = strip(name);
  return ["bronze", "silver", "diamond", "vip"].includes(k) ? `rank rank-${k}` : "rank";
};

export const STATUS_LABEL = { con: "Còn hàng", sap_het: "Sắp hết", het: "Hết hàng" } as const;

export const donCode = (id: number) => "DD-" + String(id).padStart(4, "0");

export const ORDER_LABEL = {
  ChoXacNhan: "Chờ xác nhận",
  DaXacNhan: "Đã xác nhận",
  DaHoanTat: "Hoàn tất",
  TuChoi: "Đã từ chối",
} as const;
