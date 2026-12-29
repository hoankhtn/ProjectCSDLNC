import { repo } from "@/lib/repo";
import { ok, fail, int, date, optInt } from "@/lib/http";
import { audit, guard, resolveBranchScope } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "LeTan"]);
    const sp = new URL(req.url).searchParams;
    const maCN = resolveBranchScope(s, optInt(sp.get("maCN")));
    const ngay = sp.get("ngay") ? date(sp.get("ngay"), "Ngày") : todayLocal();
    const gioRaw = sp.get("gio");
    const gio = gioRaw !== null && gioRaw !== "" ? Number(gioRaw) : undefined;
    return ok(await repo.baoCaoCheckIn(maCN, ngay, Number.isInteger(gio) ? gio : undefined));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "LeTan"]);
    const b = await req.json().catch(() => ({}));
    const maHV = int(b.maHV, "Mã hội viên");
    const maTB = int(b.maTB, "Mã thiết bị");
    const r = await repo.checkIn(maHV, maTB);
    await audit(s, "CHECK_IN", "CHECK_IN", r.maCheckIn, `HV#${maHV} – TB#${maTB} – CN#${r.maCN} (${r.elapsedMs}ms)`);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
