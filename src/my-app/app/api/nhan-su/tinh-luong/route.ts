import { repo } from "@/lib/repo";
import { ok, fail, optInt } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "PT"]);
    const sp = new URL(req.url).searchParams;
    const [curY, curM] = todayLocal().split("-").map(Number);
    const thang = Math.min(12, Math.max(1, optInt(sp.get("thang")) ?? curM));
    const nam = optInt(sp.get("nam")) ?? curY;
    // PT chi xem phieu luong & hoa hong cua chinh minh
    const maNV = s.role === "PT" ? (s.nv ?? -1) : optInt(sp.get("maNV"));
    const maCN = s.role === "QuanLyCN" ? (s.cn ?? undefined) : optInt(sp.get("maCN"));
    const [rows, doiChieu] = await Promise.all([
      repo.bangLuongThang({ thang, nam, maNV, maCN, limit: s.role === "PT" ? 1 : 100 }),
      s.role === "BanGiamDoc" ? repo.doiChieuNS1e(thang, nam) : Promise.resolve(null),
    ]);
    return ok({ thang, nam, rows, doiChieu });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const [curY, curM] = todayLocal().split("-").map(Number);
    const thang = Math.min(12, Math.max(1, Number(b.thang ?? curM)));
    const nam = Number(b.nam ?? curY);
    const r = await repo.tinhLuongThang(thang, nam);
    await audit(s, "TINH_LUONG_THANG", "BANG_LUONG_THANG", `${thang}/${nam}`, `${r.soBangLuong} bảng lương, ${r.tongBuoiPT} buổi PT, ${r.tongHoaHong}đ (${r.elapsedMs}ms)`);
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
