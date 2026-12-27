import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { validateGoi } from "@/lib/validate";
import type { GoiInput } from "@/lib/types";

export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy"]);
    const sp = new URL(req.url).searchParams;
    return ok(
      await repo.danhSachGoi({
        maCN: int(sp.get("maCN"), "Mã chi nhánh"),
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
    const s = await guard(req, ["QuanLy"]);
    const b = await req.json().catch(() => ({}));
    const i = validateGoi(b, false) as GoiInput;
    const r = await repo.taoGoi(i);
    await audit(s, "TAO_GOI", "GOI_DICH_VU", r.maGoi, `${i.tenGoi} – ${i.giaTien}đ`);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
