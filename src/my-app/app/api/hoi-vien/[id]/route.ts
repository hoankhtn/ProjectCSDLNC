import { repo } from "@/lib/repo";
import { ok, fail, int, date } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maHV = int((await params).id, "Mã hội viên");
    const b = await req.json().catch(() => ({}));
    const i: Record<string, unknown> = {};
    if (b.hoTen !== undefined) {
      i.hoTen = String(b.hoTen).trim();
      if ((i.hoTen as string).length < 2) throw new AppError("Họ tên hội viên phải có ít nhất 2 ký tự.");
    }
    if (b.sdt !== undefined) i.sdt = b.sdt ? String(b.sdt).trim() : null;
    if (b.email !== undefined) i.email = b.email ? String(b.email).trim() : null;
    if (b.cccd !== undefined) i.cccd = b.cccd ? String(b.cccd).trim() : null;
    if (b.gioiTinh !== undefined) i.gioiTinh = b.gioiTinh ? String(b.gioiTinh).trim() : null;
    if (b.ngaySinh !== undefined) i.ngaySinh = b.ngaySinh ? date(b.ngaySinh, "Ngày sinh") : null;
    await repo.suaHoiVien(maHV, i as never);
    await audit(s, "SUA_HOI_VIEN", "HOI_VIEN", maHV, JSON.stringify(i));
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maHV = int((await params).id, "Mã hội viên");
    await repo.xoaHoiVien(maHV);
    await audit(s, "XOA_HOI_VIEN", "HOI_VIEN", maHV);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
