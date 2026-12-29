import { repo } from "@/lib/repo";
import { ok, fail, int, date } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const maNV = int(b.maNV, "Mã nhân viên");
    const mucLuongMoi = Number(b.mucLuongMoi);
    if (!Number.isFinite(mucLuongMoi) || mucLuongMoi <= 0) throw new AppError("Mức lương mới phải lớn hơn 0.");
    const ngayHieuLuc = date(b.ngayHieuLuc, "Ngày hiệu lực");
    await repo.capNhatLuong({ maNV, mucLuongMoi, ngayHieuLuc });
    await audit(s, "CAP_NHAT_LUONG", "NHAN_VIEN", maNV, `Lương mới ${mucLuongMoi}đ từ ${ngayHieuLuc}`);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
