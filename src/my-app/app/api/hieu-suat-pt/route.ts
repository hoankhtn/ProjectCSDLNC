import { repo } from "@/lib/repo";
import { ok, fail, optInt } from "@/lib/http";
import { guard, resolveBranchScope } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN"]);
    const sp = new URL(req.url).searchParams;
    const maCN = resolveBranchScope(s, optInt(sp.get("maCN")));
    const [curY, curM] = todayLocal().split("-").map(Number);
    const thang = Math.min(12, Math.max(1, optInt(sp.get("thang")) ?? curM));
    const nam = optInt(sp.get("nam")) ?? curY;
    return ok(await repo.hieuSuatPTChiNhanh({ maCN, thang, nam }));
  } catch (e) {
    return fail(e);
  }
}
