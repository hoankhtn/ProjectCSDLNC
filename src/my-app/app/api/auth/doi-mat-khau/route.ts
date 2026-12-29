import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, checkPasswordPolicy, guard, hashPassword, verifyPassword } from "@/lib/auth";
import { ALL_ROLES } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const s = await guard(req, ALL_ROLES);
    const b = await req.json().catch(() => ({}));
    const cu = String(b.matKhauCu ?? "");
    const moi = String(b.matKhauMoi ?? "");
    const acc = await repo.timTaiKhoanTheoMa(s.tk);
    if (!acc || !(await verifyPassword(cu, acc.matKhauHash))) throw new AppError("Mật khẩu hiện tại không đúng.");
    checkPasswordPolicy(moi);
    if (moi === cu) throw new AppError("Mật khẩu mới phải khác mật khẩu cũ.");
    await repo.capNhatMatKhau(s.tk, await hashPassword(moi));
    await audit(s, "DOI_MAT_KHAU", "TAI_KHOAN", s.tk);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
