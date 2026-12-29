import { ok, fail } from "@/lib/http";
import { guard } from "@/lib/auth";
import { ALL_ROLES, type Me } from "@/lib/types";
import { repo } from "@/lib/repo";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const s = await guard(req, ALL_ROLES);
    let tenCN: string | null = null;
    if (s.cn) {
      const cns = await repo.chiNhanh();
      tenCN = cns.find((c) => c.maCN === s.cn)?.tenCN ?? null;
    }
    const me: Me = { maTK: s.tk, tenDangNhap: s.tdn, vaiTro: s.role, hoTen: s.ten, maNV: s.nv, maHV: s.hv, maCN: s.cn, tenCN };
    return ok(me);
  } catch (e) {
    return fail(e);
  }
}
