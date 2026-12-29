import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { BRANCH_ROLES } from "@/lib/types";
import { AppError } from "@/lib/errors";
import { date } from "@/lib/http";

export async function GET(req: Request) {
  try {
    await guard(req, BRANCH_ROLES);
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
    if (new URL(req.url).searchParams.get("manage") === "1") {
      return ok(await repo.dsHoiVien(q || undefined));
    }
    if (q.length < 1) return ok([]);
    return ok(await repo.timHoiVien(q));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const hoTen = String(b.hoTen ?? "").trim();
    if (hoTen.length < 2) throw new AppError("Họ tên hội viên phải có ít nhất 2 ký tự.");
    const ngaySinh = b.ngaySinh ? date(b.ngaySinh, "Ngày sinh") : null;
    const r = await repo.taoHoiVien({
      hoTen,
      sdt: b.sdt ? String(b.sdt).trim() : null,
      email: b.email ? String(b.email).trim() : null,
      cccd: b.cccd ? String(b.cccd).trim() : null,
      gioiTinh: b.gioiTinh ? String(b.gioiTinh).trim() : null,
      ngaySinh,
    });
    await audit(s, "TAO_HOI_VIEN", "HOI_VIEN", r.maHV, hoTen);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
