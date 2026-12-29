import { repo } from "@/lib/repo";
import { ok, fail, date, optInt } from "@/lib/http";
import { guard, resolveBranchScope } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { todayLocal } from "@/lib/util";
import type { KyDoanhThu } from "@/lib/types";

const KYS: KyDoanhThu[] = ["ngay", "thang", "quy", "nam"];

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const cap = sp.get("cap") ?? "chi-nhanh";
    const ky = (sp.get("ky") ?? "thang") as KyDoanhThu;
    if (!KYS.includes(ky)) throw new AppError("Kỳ báo cáo phải là ngay, thang, quy hoặc nam.");
    const ngay = sp.get("ngay") ? date(sp.get("ngay"), "Ngày tham chiếu") : todayLocal();

    if (cap === "cong-ty") {
      await guard(req, ["BanGiamDoc"]);
      return ok(await repo.doanhThuCongTy({ ky, ngay }));
    }
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const maCN = resolveBranchScope(s, optInt(sp.get("maCN")));
    const doiSoat = sp.get("doiSoat") === "1";
    return ok(await repo.doanhThuChiNhanh({ maCN, ky, ngay, doiSoat }));
  } catch (e) {
    return fail(e);
  }
}
