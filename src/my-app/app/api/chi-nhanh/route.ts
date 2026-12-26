import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { guard } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy", "PT", "HoiVien"]);
    return ok(await repo.chiNhanh());
  } catch (e) {
    return fail(e);
  }
}
