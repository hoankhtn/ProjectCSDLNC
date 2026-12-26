import { repo } from "@/lib/repo";
import { ok, fail, optInt } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, checkPasswordPolicy, guard, hashPassword, randomPassword } from "@/lib/auth";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["QuanLy", "PT", "HoiVien"];

export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy"]);
    const sp = new URL(req.url).searchParams;
    const vt = sp.get("vaiTro") as Role | null;
    return ok(await repo.dsTaiKhoan({ q: (sp.get("q") ?? "").trim().slice(0, 50) || undefined, vaiTro: vt && ROLES.includes(vt) ? vt : undefined }));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["QuanLy"]);
    const b = await req.json().catch(() => ({}));
    const vaiTro = b.vaiTro as Role;
    if (!ROLES.includes(vaiTro)) throw new AppError("Vai trò không hợp lệ.");
    const maNV = vaiTro === "PT" ? optInt(String(b.maNV ?? "")) : undefined;
    const maHV = vaiTro === "HoiVien" ? optInt(String(b.maHV ?? "")) : undefined;
    if (vaiTro === "PT" && !maNV) throw new AppError("Chọn PT cần tạo tài khoản.");
    if (vaiTro === "HoiVien" && !maHV) throw new AppError("Chọn hội viên cần tạo tài khoản.");
    const ten = String(b.tenDangNhap ?? (vaiTro === "PT" ? `pt${maNV}` : vaiTro === "HoiVien" ? `hv${maHV}` : "")).trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,50}$/.test(ten)) throw new AppError("Tên đăng nhập 3–50 ký tự, chỉ gồm chữ thường, số, dấu . _ -");
    const matKhau = b.matKhau ? String(b.matKhau) : randomPassword();
    checkPasswordPolicy(matKhau);
    const hoTen = vaiTro === "QuanLy" ? String(b.hoTen ?? "").trim().slice(0, 100) : undefined;
    const r = await repo.taoTaiKhoan({ tenDangNhap: ten, hash: await hashPassword(matKhau), vaiTro, hoTen, maNV, maHV });
    await audit(s, "TAO_TAI_KHOAN", "TAI_KHOAN", r.maTK, `${ten} (${vaiTro})`);
    return ok({ maTK: r.maTK, tenDangNhap: ten, hoTen: r.hoTen, matKhau }, 201); // mat khau chi hien 1 lan nay
  } catch (e) {
    return fail(e);
  }
}
