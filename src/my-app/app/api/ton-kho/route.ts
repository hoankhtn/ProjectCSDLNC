import { repo } from "@/lib/repo";
import { ok, fail, int, optInt } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard, resolveBranchScope } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const sp = new URL(req.url).searchParams;
    const maCN = resolveBranchScope(s, optInt(sp.get("maCN")));
    return ok(await repo.tonKhoChiNhanh({
      maCN,
      loai: sp.get("loai") || undefined,
      sapHet: sp.get("sapHet") === "1",
      q: (sp.get("q") ?? "").trim().slice(0, 60) || undefined,
    }));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const b = await req.json().catch(() => ({}));
    const maCN = resolveBranchScope(s, int(b.maCN, "Mã chi nhánh"));
    const maSP = int(b.maSP, "Mã sản phẩm");
    const delta = Number(b.soLuongThayDoi);
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 10000) {
      throw new AppError("Số lượng thay đổi phải là số nguyên khác 0.");
    }
    const r = await repo.dieuChinhTonKho(maSP, maCN, delta);
    await audit(s, "DIEU_CHINH_TON_KHO", "TON_KHO", `${maCN}:${maSP}`, `Delta: ${delta > 0 ? "+" : ""}${delta} -> tồn ${r.soLuongTon}`);
    return ok(r);
  } catch (e) {
    return fail(e);
  }
}
