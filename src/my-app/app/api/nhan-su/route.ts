import { repo } from "@/lib/repo";
import { ok, fail, optInt, date, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN"]);
    const sp = new URL(req.url).searchParams;
    const reqCN = optInt(sp.get("maCN"));
    const maCN = s.role === "BanGiamDoc" ? reqCN : (s.cn ?? undefined);
    // Kich ban NS1c: Chi nhanh X co nhung PT nao tai ngay t
    if (sp.get("mode") === "ptTaiNgay" && maCN) {
      const ngay = date(sp.get("ngay"), "Ngày tra cứu");
      return ok(await repo.ptTaiChiNhanhNgay(maCN, ngay));
    }
    return ok(await repo.dsNhanVien({
      maCN,
      chucVu: sp.get("chucVu") || undefined,
      trangThai: sp.get("trangThai") || undefined,
      q: (sp.get("q") ?? "").trim().slice(0, 60) || undefined,
      limit: Math.min(200, optInt(sp.get("limit")) ?? 100),
    }));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const hoTen = String(b.hoTen ?? "").trim();
    if (hoTen.length < 2) throw new AppError("Họ tên nhân viên phải có ít nhất 2 ký tự.");
    const maCN = int(b.maCN, "Mã chi nhánh");
    const ngayVaoLam = date(b.ngayVaoLam, "Ngày vào làm");
    const luongCoBan = Number(b.luongCoBan);
    if (!Number.isFinite(luongCoBan) || luongCoBan < 0) throw new AppError("Lương cơ bản không hợp lệ.");
    const r = await repo.taoNhanVien({
      maCN,
      hoTen,
      sdt: b.sdt ? String(b.sdt).trim() : null,
      chucVu: b.chucVu ? String(b.chucVu).trim() : null,
      ngayVaoLam,
      trangThai: String(b.trangThai ?? "Dang lam"),
      luongCoBan,
    });
    await audit(s, "TAO_NHAN_VIEN", "NHAN_VIEN", r.maNV, hoTen);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
