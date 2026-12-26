import { repo } from "@/lib/repo";
import { ok, fail, int } from "@/lib/http";
import { audit, guard } from "@/lib/auth";
import { validateGoi } from "@/lib/validate";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await guard(req, ["QuanLy"]);
    const b = await req.json().catch(() => ({}));
    const maGoi = int((await params).id, "Mã gói");
    const i = validateGoi(b, true);
    await repo.suaGoi(maGoi, i);
    await audit(s, "SUA_GOI", "GOI_DICH_VU", maGoi, JSON.stringify(i));
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
