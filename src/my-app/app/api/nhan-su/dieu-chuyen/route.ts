import { repo } from "@/lib/repo";
import { ok, fail, int, date } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { CHUC_VU_LIST } from "@/lib/util";

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const maNV = int(b.maNV, "Mã nhân viên");
    const maCNMoi = int(b.maCNMoi, "Chi nhánh mới");
    const ngayChuyen = date(b.ngayChuyen, "Ngày điều chuyển");
    const chucVuMoi = b.chucVuMoi ? String(b.chucVuMoi).trim() : null;
    if (chucVuMoi && !(CHUC_VU_LIST as readonly string[]).includes(chucVuMoi)) {
      throw new AppError("Chức vụ mới không hợp lệ.");
    }
    await repo.dieuChuyenNhanVien({ maNV, maCNMoi, ngayChuyen, chucVuMoi });
    await audit(s, "DIEU_CHUYEN_NV", "NHAN_VIEN", maNV, `→ CN#${maCNMoi} từ ${ngayChuyen}${chucVuMoi ? " (" + chucVuMoi + ")" : ""}`);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
