import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { guard } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const s = await guard(req, ["HoiVien"]);
    const profile = await repo.hoSoHoiVien(s.hv ?? -1);
    if (!profile) throw new AppError("Không tìm thấy hồ sơ hội viên.", "notfound");
    return ok(profile);
  } catch (e) {
    return fail(e);
  }
}
