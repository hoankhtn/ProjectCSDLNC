import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";
import { RE_TIME } from "@/lib/util";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maCN = int((await params).id, "Mã chi nhánh");
    const b = await req.json().catch(() => ({}));
    const i: Partial<{ tenCN: string; diaChi: string | null; sdt: string | null; gioMoCua: string | null; gioDongCua: string | null }> = {};
    if (b.tenCN !== undefined) {
      i.tenCN = String(b.tenCN).trim();
      if (i.tenCN.length < 3) throw new AppError("Tên chi nhánh phải có ít nhất 3 ký tự.");
    }
    if (b.diaChi !== undefined) i.diaChi = b.diaChi ? String(b.diaChi).trim() : null;
    if (b.sdt !== undefined) i.sdt = b.sdt ? String(b.sdt).trim() : null;
    for (const key of ["gioMoCua", "gioDongCua"] as const) {
      if (b[key] !== undefined) {
        const value = b[key] ? String(b[key]) : null;
        if (value && !RE_TIME.test(value)) throw new AppError(`${key === "gioMoCua" ? "Giờ mở cửa" : "Giờ đóng cửa"} phải có dạng HH:MM.`);
        i[key] = value;
      }
    }
    if (i.gioMoCua && i.gioDongCua && i.gioDongCua <= i.gioMoCua) {
      throw new AppError("Giờ đóng cửa phải sau giờ mở cửa.");
    }
    await repo.suaChiNhanh(maCN, i);
    await audit(s, "SUA_CHI_NHANH", "CHI_NHANH", maCN, JSON.stringify(i));
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const maCN = int((await params).id, "Mã chi nhánh");
    await repo.xoaChiNhanh(maCN);
    await audit(s, "XOA_CHI_NHANH", "CHI_NHANH", maCN);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
