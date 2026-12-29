import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard, hashPassword, randomPassword } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maTK = int((await params).id, "Mã tài khoản");
    const b = await req.json().catch(() => ({}));
    const acc = await repo.timTaiKhoanTheoMa(maTK);
    if (!acc) throw new AppError("Không tìm thấy tài khoản.", "notfound");
    if (b.hanhDong === "datLaiMatKhau") {
      const mk = randomPassword();
      await repo.capNhatMatKhau(maTK, await hashPassword(mk));
      await audit(s, "DAT_LAI_MAT_KHAU", "TAI_KHOAN", maTK, acc.tenDangNhap);
      return ok({ matKhau: mk });
    }
    if (b.hanhDong === "khoa" || b.hanhDong === "mo") {
      if (maTK === s.tk) throw new AppError("Không thể tự khóa tài khoản của chính mình.", "rule");
      await repo.datKhoaTaiKhoan(maTK, b.hanhDong === "khoa");
      await audit(s, b.hanhDong === "khoa" ? "KHOA_TAI_KHOAN" : "MO_TAI_KHOAN", "TAI_KHOAN", maTK, acc.tenDangNhap);
      return ok({ ok: true });
    }
    throw new AppError("Hành động không hợp lệ.");
  } catch (e) {
    return fail(e);
  }
}
