import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard, resolveBranchScope } from "@/lib/auth";
import { validateGoi } from "@/lib/validate";
import { BRANCH_ROLES, type GoiInput } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const s = await guard(req, BRANCH_ROLES);
    const sp = new URL(req.url).searchParams;
    const maCN = resolveBranchScope(s, int(sp.get("maCN") ?? s.cn ?? 1, "Mã chi nhánh"));
    return ok(
      await repo.danhSachGoi({
        maCN,
        q: (sp.get("q") ?? "").trim().slice(0, 60) || undefined,
        loai: sp.get("loai") || undefined,
        trangThai: sp.get("trangThai") || undefined,
      }),
    );
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc"]);
    const b = await req.json().catch(() => ({}));
    const i = validateGoi(b, false) as GoiInput;
    const r = await repo.taoGoi(i);
    await audit(s, "TAO_GOI", "GOI_DICH_VU", r.maGoi, `${i.tenGoi} – ${i.giaTien}đ`);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
