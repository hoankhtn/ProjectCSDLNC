import { repo } from "@/lib/repo";
import { ok, fail, optInt, date } from "@/lib/http";
import { guard } from "@/lib/auth";
import { BRANCH_ROLES } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const s = await guard(req, [...BRANCH_ROLES, "HoiVien"]);
    const sp = new URL(req.url).searchParams;
    const reqCN = optInt(sp.get("maCN"));
    const maCN = s.role === "BanGiamDoc" || s.role === "HoiVien" ? reqCN : (reqCN ?? s.cn ?? undefined);
    const ngayRaw = sp.get("ngay");
    const ngay = ngayRaw ? date(ngayRaw, "Ngày") : undefined;
    const q = (sp.get("q") ?? "").trim().slice(0, 60) || undefined;
    const list = await repo.timPT({ maCN, ngay, q });
    return ok(s.role === "HoiVien" ? list.map((p) => ({ ...p, sdt: null })) : list);
  } catch (e) {
    return fail(e);
  }
}
