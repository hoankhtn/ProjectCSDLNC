import { AppError } from "@/lib/errors";
import { audit, checkPasswordPolicy, hashPassword, startSession } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { repo } from "@/lib/repo";
import { usernameForRole } from "@/lib/usernames";

export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== req.headers.get("host")) throw new AppError("Yêu cầu không hợp lệ.", "forbidden");
    const body = await req.json().catch(() => ({}));
    const hoTen = String(body.hoTen ?? "").trim();
    if (hoTen.length < 2 || hoTen.length > 100) throw new AppError("Họ tên phải từ 2 đến 100 ký tự.");

    const sdt = String(body.sdt ?? "").replace(/\D/g, "");
    if (!/^\d{9,12}$/.test(sdt)) throw new AppError("Số điện thoại phải có từ 9 đến 12 chữ số.");

    const rawEmail = String(body.email ?? "").trim().toLowerCase();
    const email = rawEmail || null;
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      throw new AppError("Email không hợp lệ.");
    }

    const tenDangNhap = usernameForRole(String(body.tenDangNhap ?? ""), "HoiVien");
    const matKhau = String(body.matKhau ?? "");
    checkPasswordPolicy(matKhau);
    const account = await repo.dangKyHoiVien({
      hoTen,
      sdt,
      email,
      tenDangNhap,
      hash: await hashPassword(matKhau),
    });

    await startSession({ tk: account.maTK, tdn: tenDangNhap, role: "HoiVien", ten: hoTen, nv: null, hv: account.maHV });
    await audit({ tk: account.maTK, tdn: tenDangNhap, role: "HoiVien" }, "DANG_KY", "TAI_KHOAN", account.maTK);
    return ok({ home: "/hoi-vien" }, 201);
  } catch (e) {
    return fail(e);
  }
}
