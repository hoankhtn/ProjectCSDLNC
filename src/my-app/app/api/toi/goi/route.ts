import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { guard } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const s = await guard(req, ["HoiVien"]);
    return ok(await repo.goiCuaHoiVien(s.hv as number));
  } catch (e) {
    return fail(e);
  }
}
