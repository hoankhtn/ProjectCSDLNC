import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppError } from "./errors";
import { repo } from "./repo";
import type { Role } from "./types";
export { hashPassword, verifyPassword, checkPasswordPolicy, randomPassword } from "./password";

export const COOKIE = "fl_session";
const SESSION_HOURS = 8;

export type Session = { tk: number; tdn: string; role: Role; ten: string; nv: number | null; hv: number | null; exp: number };

// ---------- Phien dang nhap: cookie ky HMAC, HttpOnly ----------
function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("Thiếu AUTH_SECRET (tối thiểu 16 ký tự) trong biến môi trường.");
  return "dev-only-secret-khong-dung-khi-trien-khai";
}
const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export function makeToken(s: Omit<Session, "exp">): string {
  const body = b64(JSON.stringify({ ...s, exp: Date.now() + SESSION_HOURS * 3600_000 }));
  return `${body}.${sign(body)}`;
}

export function readToken(t: string | undefined): Session | null {
  if (!t) return null;
  const [body, mac] = t.split(".");
  if (!body || !mac) return null;
  const want = Buffer.from(sign(body));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  return readToken((await cookies()).get(COOKIE)?.value);
}

export async function startSession(s: Omit<Session, "exp">) {
  (await cookies()).set(COOKIE, makeToken(s), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const HOME: Record<Role, string> = {
  QuanLy: "/quan-ly",
  PT: "/pt",
  HoiVien: "/hoi-vien",
  LeTan: "/le-tan",
  NVBH: "/ban-hang",
};

/** Dung o dau MOI route handler: bat buoc dang nhap, dung vai tro, va chan yeu cau gia mach (CSRF). */
export async function guard(req: Request, roles: Role[]): Promise<Session> {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("origin");
    const host = (await headers()).get("host");
    if (origin && host && new URL(origin).host !== host) throw new AppError("Yêu cầu không hợp lệ (sai nguồn gửi).", "forbidden");
  }
  const s = await getSession();
  if (!s) throw new AppError("Bạn cần đăng nhập để tiếp tục.", "auth");
  if (!(await stillActive(s))) throw new AppError("Phiên đăng nhập không còn hiệu lực.", "auth");
  if (!roles.includes(s.role)) throw new AppError("Bạn không có quyền thực hiện thao tác này.", "forbidden");
  return s;
}

/** Tai khoan bi khoa/xoa hoac doi vai tro thi phien cu mat hieu luc ngay. */
export async function stillActive(s: Session): Promise<boolean> {
  const a = await repo.timTaiKhoanTheoMa(s.tk);
  return !!a && a.trangThai === "HoatDong" && a.vaiTro === s.role && a.maNV === s.nv && a.maHV === s.hv;
}

/** Dung trong layout cua tung cong: sai vai tro thi chuyen ve cong dung vai tro, chua dang nhap thi ve trang dang nhap. */
export async function requirePage(role: Role | Role[]): Promise<Session> {
  const s = await getSession();
  if (!s || !(await stillActive(s))) redirect("/dang-nhap");
  if (!(Array.isArray(role) ? role : [role]).includes(s.role)) redirect(HOME[s.role]);
  return s;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
}

/** Ghi nhat ky thao tac. Loi ghi nhat ky khong lam hong thao tac chinh nhung duoc in ra log may chu. */
export async function audit(s: Pick<Session, "tk" | "tdn" | "role"> | null, hanhDong: string, doiTuong?: string, maDoiTuong?: string | number, chiTiet?: string, tenThu?: string) {
  try {
    await repo.ghiNhatKy({
      maTK: s?.tk ?? null, tenDangNhap: s?.tdn ?? tenThu ?? null, vaiTro: s?.role ?? null, hanhDong,
      doiTuong: doiTuong ?? null, maDoiTuong: maDoiTuong !== undefined ? String(maDoiTuong) : null,
      chiTiet: chiTiet?.slice(0, 1000) ?? null, ip: await clientIp(),
    });
  } catch (e) {
    console.error("[audit] khong ghi duoc nhat ky:", (e as Error).message);
  }
}
