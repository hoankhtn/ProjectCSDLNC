import { repo } from "@/lib/repo";
import { ok, fail, date } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const ngay = b.ngay ? date(b.ngay, "Ngày đối soát") : todayLocal();
    const r = await repo.chayDoiSoatDem(ngay);
    await audit(s, "DOI_SOAT_LOYALTY", "HOI_VIEN", r.ngayDoiSoat, `Điều chỉnh ${r.soHoiVienDieuChinh} hội viên (${r.elapsedMs}ms)`);
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
