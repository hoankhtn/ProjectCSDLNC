import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard, resolveBranchScope } from "@/lib/auth";
import { BRANCH_ROLES } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  try {
    const s = await guard(req, BRANCH_ROLES);
    const maCN = resolveBranchScope(s, int((await params).id, "Mã chi nhánh"));
    return ok(await repo.dichVuChiNhanh(maCN));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN"]);
    const maCN = resolveBranchScope(s, int((await params).id, "Mã chi nhánh"));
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
