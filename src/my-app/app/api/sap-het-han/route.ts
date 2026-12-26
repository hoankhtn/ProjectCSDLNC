import { repo } from "@/lib/repo";
import { ok, fail, date, optInt } from "@/lib/http";
import { guard } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy"]);
    const sp = new URL(req.url).searchParams;
    const ngay = sp.get("ngay") ? date(sp.get("ngay"), "Ngày tham chiếu") : todayLocal();
    const soNgay = Math.min(optInt(sp.get("soNgay")) ?? 7, 60);
    return ok(await repo.sapHetHan({ ngay, soNgay }));
  } catch (e) {
    return fail(e);
  }
}
