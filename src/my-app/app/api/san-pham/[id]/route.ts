import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maSP = int((await params).id, "Mã sản phẩm");
    const b = await req.json().catch(() => ({}));
    const i: Record<string, unknown> = {};
    if (b.tenSP !== undefined) {
      i.tenSP = String(b.tenSP).trim();
      if ((i.tenSP as string).length < 2) throw new AppError("Tên sản phẩm phải có ít nhất 2 ký tự.");
    }
    if (b.loai !== undefined) i.loai = b.loai ? String(b.loai).trim() : null;
    if (b.giaBan !== undefined) {
      i.giaBan = Number(b.giaBan);
      if (!Number.isFinite(i.giaBan) || (i.giaBan as number) < 0) throw new AppError("Giá bán không hợp lệ.");
    }
    if (b.mucTonToiThieu !== undefined) {
      i.mucTonToiThieu = Number(b.mucTonToiThieu);
      if (!Number.isInteger(i.mucTonToiThieu) || (i.mucTonToiThieu as number) < 0) throw new AppError("Mức tồn tối thiểu không hợp lệ.");
    }
    await repo.suaSanPham(maSP, i as never);
    await audit(s, "SUA_SAN_PHAM", "SAN_PHAM", maSP, JSON.stringify(i));
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maSP = int((await params).id, "Mã sản phẩm");
    await repo.xoaSanPham(maSP);
    await audit(s, "XOA_SAN_PHAM", "SAN_PHAM", maSP);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
