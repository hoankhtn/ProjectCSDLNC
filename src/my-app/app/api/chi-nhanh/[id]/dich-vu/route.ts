import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  try {
    await guard(req, ["QuanLy"]);
    return ok(await repo.dichVuChiNhanh(int((await params).id, "Mã chi nhánh")));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const s = await guard(req, ["QuanLy"]);
    const maCN = int((await params).id, "Mã chi nhánh");
    const b = await req.json().catch(() => ({}));
    if (typeof b.bat !== "boolean") throw new AppError("Thiếu trường bat (true/false).");
    const maDV = int(b.maDV, "Mã dịch vụ");
    await repo.datDichVuChiNhanh(maCN, maDV, b.bat);
    await audit(s, b.bat ? "BAT_DICH_VU_CN" : "TAT_DICH_VU_CN", "CHI_NHANH", maCN, `Dịch vụ #${maDV}`);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
