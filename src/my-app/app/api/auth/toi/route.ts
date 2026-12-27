import { ok, fail } from "@/lib/http";
import { guard } from "@/lib/auth";
import type { Me } from "@/lib/types";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const s = await guard(req, ["QuanLy", "PT", "HoiVien", "LeTan", "NVBH"]);
    const me: Me = { maTK: s.tk, tenDangNhap: s.tdn, vaiTro: s.role, hoTen: s.ten, maNV: s.nv, maHV: s.hv };
    return ok(me);
  } catch (e) {
    return fail(e);
  }
}
