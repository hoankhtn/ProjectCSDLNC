import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { employeeForRole } from "@/lib/server/staff";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["QuanLy", "HoiVien", "LeTan"]);
    const maLH = int((await params).id, "Mã lịch hẹn");
    const maCN = s.role === "LeTan" ? (await employeeForRole(s.nv, "LeTan")).maCN : undefined;
    await repo.huyLich(maLH, s.role === "HoiVien" ? (s.hv ?? -1) : undefined, maCN);
    await audit(s, "HUY_LICH_PT", "LICH_HEN_PT", maLH);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
