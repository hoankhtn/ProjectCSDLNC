import { repo } from "@/lib/repo";
import { ok, fail, date, optInt } from "@/lib/http";
import { guard, resolveBranchScope } from "@/lib/auth";
import { todayLocal } from "@/lib/util";
import { BRANCH_ROLES } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const s = await guard(req, BRANCH_ROLES);
    const sp = new URL(req.url).searchParams;
    const ngay = sp.get("ngay") ? date(sp.get("ngay"), "Ngày tham chiếu") : todayLocal();
    const soNgay = Math.min(optInt(sp.get("soNgay")) ?? 7, 90);
    const reqCN = optInt(sp.get("maCN"));
    const maCN = s.role === "BanGiamDoc" ? reqCN : resolveBranchScope(s, reqCN);
    const kieu = sp.get("kieu") ?? "sapHetHan";
    if (kieu === "chuaQuayLai") {
      return ok({ ngayThamChieu: ngay, soNgay, rows: await repo.lauNgayChuaQuayLai({ ngay, soNgay, maCN }) });
    }
    return ok(await repo.sapHetHan({ ngay, soNgay, maCN }));
  } catch (e) {
    return fail(e);
  }
}
