import { repo } from "@/lib/repo";
import { ok, fail, date } from "@/lib/http";
import { guard } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy"]);
    const n = new URL(req.url).searchParams.get("ngay");
    return ok(await repo.tongQuan(n ? date(n, "Ngày") : todayLocal()));
  } catch (e) {
    return fail(e);
  }
}
