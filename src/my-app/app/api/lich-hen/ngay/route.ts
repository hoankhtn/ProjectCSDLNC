import { repo } from "@/lib/repo";
import { ok, fail, int, optInt, date } from "@/lib/http";
import { guard } from "@/lib/auth";
import { BRANCH_ROLES } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const s = await guard(req, [...BRANCH_ROLES, "HoiVien"]);
    const sp = new URL(req.url).searchParams;
    const maHV = s.role === "HoiVien" ? (s.hv ?? undefined) : optInt(sp.get("maHV"));
    const r = await repo.lichTrongNgay(int(sp.get("maPT"), "Mã PT"), maHV, date(sp.get("ngay"), "Ngày"));
    if (s.role === "HoiVien") {
      r.pt = r.pt.map((b) => (b.maHV === s.hv ? b : { ...b, maHV: 0, tenHV: "Đã có lịch", maLH: 0 }));
    }
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
