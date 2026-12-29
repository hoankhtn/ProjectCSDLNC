import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["HoiVien"]);
    const maLH = int((await params).id, "Mã lịch hẹn");
    const b = await req.json().catch(() => ({}));
    const soSao = Number(b.soSao);
    if (!Number.isInteger(soSao) || soSao < 1 || soSao > 5) throw new AppError("Số sao phải từ 1 đến 5.");
    const nhanXet = String(b.nhanXet ?? "").trim().slice(0, 500) || undefined;
    await repo.danhGiaLich(maLH, s.hv ?? -1, soSao, nhanXet);
    await audit(s, "DANH_GIA_PT", "LICH_HEN_PT", maLH, `${soSao} sao`);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
