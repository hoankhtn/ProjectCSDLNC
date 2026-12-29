import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
    return ok(await repo.dsSanPham(q || undefined));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const tenSP = String(b.tenSP ?? "").trim();
    if (tenSP.length < 2) throw new AppError("Tên sản phẩm phải có ít nhất 2 ký tự.");
    const giaBan = Number(b.giaBan);
    const mucTonToiThieu = Number(b.mucTonToiThieu ?? 0);
    if (!Number.isFinite(giaBan) || giaBan < 0) throw new AppError("Giá bán không hợp lệ.");
    if (!Number.isInteger(mucTonToiThieu) || mucTonToiThieu < 0) throw new AppError("Mức tồn tối thiểu không hợp lệ.");
    const r = await repo.taoSanPham({
      tenSP,
      loai: b.loai ? String(b.loai).trim() : null,
      giaBan,
      mucTonToiThieu,
    });
    await audit(s, "TAO_SAN_PHAM", "SAN_PHAM", r.maSP, tenSP);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
