import { repo } from "@/lib/repo";
import { ok, fail, int, date } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { guard } from "@/lib/auth";
import { BRANCH_ROLES } from "@/lib/types";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, [...BRANCH_ROLES, "HoiVien"]);
    const maHV = int((await params).id, "Mã hội viên");
    if (s.role === "HoiVien" && maHV !== s.hv) throw new AppError("Bạn không có quyền xem dữ liệu của hội viên khác.", "forbidden");
    const ngay = date(new URL(req.url).searchParams.get("ngay"), "Ngày");
    return ok(await repo.goiPTHoiVien(maHV, ngay));
  } catch (e) {
    return fail(e);
  }
}
