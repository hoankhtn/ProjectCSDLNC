import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { ALL_ROLES } from "@/lib/types";
import { AppError } from "@/lib/errors";
import { RE_TIME } from "@/lib/util";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    await guard(req, ALL_ROLES);
    return ok(await repo.chiNhanh());
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const tenCN = String(b.tenCN ?? "").trim();
    if (tenCN.length < 3) throw new AppError("Tên chi nhánh phải có ít nhất 3 ký tự.");
    const gioMoCua = b.gioMoCua ? String(b.gioMoCua) : null;
    const gioDongCua = b.gioDongCua ? String(b.gioDongCua) : null;
    if (gioMoCua && !RE_TIME.test(gioMoCua)) throw new AppError("Giờ mở cửa phải có dạng HH:MM.");
    if (gioDongCua && !RE_TIME.test(gioDongCua)) throw new AppError("Giờ đóng cửa phải có dạng HH:MM.");
    if (gioMoCua && gioDongCua && gioDongCua <= gioMoCua) throw new AppError("Giờ đóng cửa phải sau giờ mở cửa.");
    const r = await repo.taoChiNhanh({
      tenCN,
      diaChi: b.diaChi ? String(b.diaChi).trim() : null,
      sdt: b.sdt ? String(b.sdt).trim() : null,
      gioMoCua,
      gioDongCua,
    });
    await audit(s, "TAO_CHI_NHANH", "CHI_NHANH", r.maCN, tenCN);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
