import { repo } from "@/lib/repo";
import { ok, fail, int, optInt, date } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { guard } from "@/lib/auth";
import { employeeForRole } from "@/lib/server/staff";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["QuanLy", "HoiVien", "LeTan"]);
    const sp = new URL(req.url).searchParams;
    const maHV = s.role === "HoiVien" ? (s.hv ?? undefined) : optInt(sp.get("maHV"));
    const maPT = int(sp.get("maPT"), "Mã PT");
    const ngay = date(sp.get("ngay"), "Ngày");
    const maCN = s.role === "LeTan" ? (await employeeForRole(s.nv, "LeTan")).maCN : undefined;
    if (s.role === "LeTan") {
      if (!(await repo.timPT({ maCN, ngay, q: String(maPT) })).some((pt) => pt.maPT === maPT)) {
        throw new AppError("PT không thuộc chi nhánh của lễ tân tại ngày đã chọn.", "forbidden");
      }
    }
    const r = await repo.lichTrongNgay(maPT, maHV, ngay, maCN);
    if (s.role === "HoiVien") {
      // Hoi vien chi biet khung gio PT da ban, khong biet ai da dat.
      r.pt = r.pt.map((b) => (b.maHV === s.hv ? b : { ...b, maHV: 0, tenHV: "Đã có lịch", maLH: 0 }));
    }
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
