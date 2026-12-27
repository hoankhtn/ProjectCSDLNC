import { repo } from "@/lib/repo";
import { ok, fail, int, optInt, date } from "@/lib/http";
import { guard } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["QuanLy", "HoiVien"]);
    const sp = new URL(req.url).searchParams;
    const maHV = s.role === "HoiVien" ? (s.hv ?? undefined) : optInt(sp.get("maHV"));
    const r = await repo.lichTrongNgay(int(sp.get("maPT"), "Mã PT"), maHV, date(sp.get("ngay"), "Ngày"));
    if (s.role === "HoiVien") {
      // Hoi vien chi biet khung gio PT da ban, khong biet ai da dat.
      r.pt = r.pt.map((b) => (b.maHV === s.hv ? b : { ...b, maHV: 0, tenHV: "Đã có lịch", maLH: 0 }));
    }
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
