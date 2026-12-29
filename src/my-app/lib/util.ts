export const GOI_TRANG_THAI = {
  dangBan: "Dang kinh doanh",
  ngung: "Ngung kinh doanh",
} as const;

// Moi loai goi can nhung dich vu nao tai chi nhanh thi moi ban duoc.
export const DICH_VU_YEU_CAU: Record<string, string[]> = {
  Gym: ["Gym"],
  Yoga: ["Yoga"],
  GroupX: ["GroupX"],
  PT: ["Gym", "Huan luyen vien ca nhan"],
  Spa: ["Spa"],
  Premium: ["Gym", "Huan luyen vien ca nhan"],
};

export const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
export const RE_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function todayLocal(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(min: number): string {
  const h = String(Math.floor(min / 60)).padStart(2, "0");
  const m = String(min % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function overlaps(aS: string, aE: string, bS: string, bE: string): boolean {
  return toMinutes(aS) < toMinutes(bE) && toMinutes(aE) > toMinutes(bS);
}

export function fmtDate(d: string): string {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export function fmtMoney(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(n)) + " ₫";
}

export function fmtCompactMoney(n: number): string {
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace(".", ",") + " tỷ";
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace(".", ",") + " tr";
  if (Math.abs(n) >= 1e3) return Math.round(n / 1e3) + "k";
  return String(Math.round(n));
}

export function fmtDateTime(dt: string): string {
  const s = dt.replace("T", " ").slice(0, 19);
  const [d, t] = s.split(" ");
  if (!d) return dt;
  return t ? `${fmtDate(d)} ${t}` : fmtDate(d);
}

/** Tinh khoang ngay [tu, den] (inclusive) cho ky doanh thu: ngay / thang / quy / nam. */
export function periodRange(ky: "ngay" | "thang" | "quy" | "nam", refDate?: string): { tu: string; den: string } {
  const d = refDate && RE_DATE.test(refDate) ? refDate : todayLocal();
  const [y, m] = d.split("-").map(Number);
  const pad = (x: number) => String(x).padStart(2, "0");
  if (ky === "ngay") return { tu: d, den: d };
  if (ky === "thang") {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { tu: `${y}-${pad(m)}-01`, den: `${y}-${pad(m)}-${pad(last)}` };
  }
  if (ky === "quy") {
    const q = Math.floor((m - 1) / 3);
    const mStart = q * 3 + 1;
    const mEnd = mStart + 2;
    const last = new Date(Date.UTC(y, mEnd, 0)).getUTCDate();
    return { tu: `${y}-${pad(mStart)}-01`, den: `${y}-${pad(mEnd)}-${pad(last)}` };
  }
  return { tu: `${y}-01-01`, den: `${y}-12-31` };
}

export const CHUC_VU_LIST = ["PT", "Le tan", "Quan ly chi nhanh", "Nhan vien ban hang"] as const;
export const CHUC_VU_LABEL: Record<string, string> = {
  PT: "Huấn luyện viên (PT)",
  "Le tan": "Lễ tân",
  "Quan ly chi nhanh": "Quản lý chi nhánh",
  "Nhan vien ban hang": "Nhân viên bán hàng",
};
export const ROLE_LABEL_MAP: Record<string, string> = {
  BanGiamDoc: "Ban giám đốc",
  QuanLyCN: "Quản lý chi nhánh",
  LeTan: "Lễ tân",
  BanHang: "Nhân viên bán hàng",
  PT: "Huấn luyện viên (PT)",
  HoiVien: "Hội viên",
};
export const HINH_THUC_TT = ["Tien mat", "VNPay", "The"] as const;
export const HINH_THUC_TT_LABEL: Record<string, string> = {
  "Tien mat": "Tiền mặt",
  VNPay: "VNPay",
  The: "Thẻ",
};

