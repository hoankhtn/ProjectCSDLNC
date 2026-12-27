import { repo } from "@/lib/repo";
import { ok, fail, optInt, date } from "@/lib/http";
import { guard } from "@/lib/auth";
import { employeeForRole } from "@/lib/server/staff";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["QuanLy", "HoiVien", "LeTan"]);
    const sp = new URL(req.url).searchParams;
    const maCN = s.role === "LeTan" ? (await employeeForRole(s.nv, "LeTan")).maCN : optInt(sp.get("maCN"));
    const ngayRaw = sp.get("ngay");
    const ngay = ngayRaw ? date(ngayRaw, "Ngày") : undefined;
    const q = (sp.get("q") ?? "").trim().slice(0, 60) || undefined;
    const list = await repo.timPT({ maCN, ngay, q });
    // Hoi vien chi can ten va ma PT de chon, khong thay so dien thoai.
    return ok(s.role === "QuanLy" ? list : list.map((p) => ({ ...p, sdt: null })));
  } catch (e) {
    return fail(e);
  }
}
