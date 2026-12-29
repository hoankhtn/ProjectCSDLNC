import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "LeTan"]);
    const b = await req.json().catch(() => ({}));
    const maHV = int(b.maHV, "Mã hội viên");
    const r = await repo.checkOut(maHV);
    await audit(s, "CHECK_OUT", "CHECK_IN", r.maCheckIn, `HV#${maHV}`);
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
