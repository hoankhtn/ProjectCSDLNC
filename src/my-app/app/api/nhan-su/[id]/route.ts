import { repo } from "@/lib/repo";
import { ok, fail, int, date } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await guard(req, ["BanGiamDoc", "QuanLyCN"]);
    const maNV = int((await params).id, "Mã nhân viên");
    const sp = new URL(req.url).searchParams;
    const nv = await repo.timNhanVien(maNV);
    if (!nv) throw new AppError("Không tìm thấy nhân viên.", "notfound");
    const [congTac, luong] = await Promise.all([repo.lichSuCongTac(maNV), repo.lichSuLuong(maNV)]);
    const ngayTra = sp.get("ngay") ? date(sp.get("ngay"), "Ngày tra cứu") : null;
    const taiNgay = ngayTra ? await repo.chiNhanhTaiThoiDiem(maNV, ngayTra) : null;
    return ok({ nhanVien: nv, lichSuCongTac: congTac, lichSuLuong: luong, traCuuNgay: ngayTra, taiNgay });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maNV = int((await params).id, "Mã nhân viên");
    const b = await req.json().catch(() => ({}));
    const i: Record<string, unknown> = {};
    if (b.maCN !== undefined) i.maCN = int(b.maCN, "Mã chi nhánh");
    if (b.hoTen !== undefined) {
      i.hoTen = String(b.hoTen).trim();
      if ((i.hoTen as string).length < 2) throw new AppError("Họ tên nhân viên phải có ít nhất 2 ký tự.");
    }
    if (b.sdt !== undefined) i.sdt = b.sdt ? String(b.sdt).trim() : null;
    if (b.chucVu !== undefined) i.chucVu = b.chucVu ? String(b.chucVu).trim() : null;
    if (b.ngayVaoLam !== undefined) i.ngayVaoLam = date(b.ngayVaoLam, "Ngày vào làm");
    if (b.trangThai !== undefined) i.trangThai = String(b.trangThai);
    if (b.luongCoBan !== undefined) {
      const luong = Number(b.luongCoBan);
      if (!Number.isFinite(luong) || luong < 0) throw new AppError("Lương cơ bản không hợp lệ.");
      i.luongCoBan = luong;
    }
    await repo.suaNhanVien(maNV, i as never);
    await audit(s, "SUA_NHAN_VIEN", "NHAN_VIEN", maNV, JSON.stringify(i));
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maNV = int((await params).id, "Mã nhân viên");
    await repo.xoaNhanVien(maNV);
    await audit(s, "XOA_NHAN_VIEN", "NHAN_VIEN", maNV);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
