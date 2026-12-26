import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["QuanLy", "HoiVien"]);
    const maLH = int((await params).id, "Mã lịch hẹn");
    await repo.huyLich(maLH, s.role === "HoiVien" ? (s.hv ?? -1) : undefined); // hoi vien chi huy duoc lich cua minh
    await audit(s, "HUY_LICH_PT", "LICH_HEN_PT", maLH);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
