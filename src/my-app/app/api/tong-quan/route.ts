import { repo } from "@/lib/repo";
import { ok, fail, date, optInt } from "@/lib/http";
import { guard, resolveBranchScope } from "@/lib/auth";
import { todayLocal } from "@/lib/util";
import { BRANCH_ROLES } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const s = await guard(req, BRANCH_ROLES);
    const sp = new URL(req.url).searchParams;
    const n = sp.get("ngay");
    const reqCN = optInt(sp.get("maCN"));
    const maCN = s.role === "BanGiamDoc" ? reqCN : resolveBranchScope(s, reqCN);
    return ok(await repo.tongQuan(n ? date(n, "Ngày") : todayLocal(), maCN));
  } catch (e) {
    return fail(e);
  }
}
