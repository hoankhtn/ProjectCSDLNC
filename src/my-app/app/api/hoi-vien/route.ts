import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { guard } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy", "LeTan"]); // hoi vien khong duoc tra cuu hoi vien khac
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
    if (q.length < 1) return ok([]);
    return ok(await repo.timHoiVien(q));
  } catch (e) {
    return fail(e);
  }
}
