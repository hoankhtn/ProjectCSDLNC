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
