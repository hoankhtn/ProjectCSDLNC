import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "PT"]);
    const maLH = int((await params).id, "Mã lịch hẹn");
    await repo.hoanThanhLich(maLH, {
      maPT: s.role === "PT" ? (s.nv ?? -1) : undefined,
      maCN: s.role === "QuanLyCN" ? (s.cn ?? -1) : undefined,
    });
    await audit(s, "HOAN_THANH_LICH_PT", "LICH_HEN_PT", maLH);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
