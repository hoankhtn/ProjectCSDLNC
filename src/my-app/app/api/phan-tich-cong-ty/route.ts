import { repo } from "@/lib/repo";
import { ok, fail, date } from "@/lib/http";
import { guard } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    await guard(req, ["BanGiamDoc"]);
    const sp = new URL(req.url).searchParams;
    const ngay = sp.get("ngay") ? date(sp.get("ngay"), "Ngày tham chiếu") : todayLocal();
    const [topGoi6Thang, phanBoHang, nhatKyDoiSoat] = await Promise.all([
      repo.topGoi6Thang(ngay),
      repo.phanBoHang(),
      repo.nhatKyDoiSoat(50),
    ]);
    return ok({ ngay, topGoi6Thang, phanBoHang, nhatKyDoiSoat });
  } catch (e) {
    return fail(e);
  }
}
