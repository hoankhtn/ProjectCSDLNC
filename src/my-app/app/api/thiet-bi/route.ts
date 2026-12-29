import { repo } from "@/lib/repo";
import { ok, fail, optInt } from "@/lib/http";
import { guard, resolveBranchScope } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "LeTan"]);
    const maCN = resolveBranchScope(s, optInt(new URL(req.url).searchParams.get("maCN")));
    return ok(await repo.thietBiChiNhanh(maCN));
  } catch (e) {
    return fail(e);
  }
}
