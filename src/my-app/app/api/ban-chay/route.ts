import { repo } from "@/lib/repo";
import { ok, fail, date, optInt } from "@/lib/http";
import { guard, resolveBranchScope } from "@/lib/auth";
import { periodRange, todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const sp = new URL(req.url).searchParams;
    const maCN = resolveBranchScope(s, optInt(sp.get("maCN")));
    const def = periodRange("thang", todayLocal());
    const tu = sp.get("tu") ? date(sp.get("tu"), "Từ ngày") : def.tu;
    const den = sp.get("den") ? date(sp.get("den"), "Đến ngày") : def.den;
    return ok(await repo.banChayChiNhanh({ maCN, tu, den }));
  } catch (e) {
    return fail(e);
  }
}
