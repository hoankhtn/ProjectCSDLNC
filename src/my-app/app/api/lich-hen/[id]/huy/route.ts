import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "LeTan", "HoiVien"]);
    const maLH = int((await params).id, "Mã lịch hẹn");
    const maHV = s.role === "HoiVien" ? (s.hv ?? -1) : undefined;
    const maCN = s.role === "QuanLyCN" || s.role === "LeTan" ? (s.cn ?? -1) : undefined;
    await repo.huyLich(maLH, maHV, maCN);
    await audit(s, "HUY_LICH_PT", "LICH_HEN_PT", maLH);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
