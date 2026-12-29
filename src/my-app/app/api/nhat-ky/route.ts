import { repo } from "@/lib/repo";
import { ok, fail, optInt } from "@/lib/http";
import { guard } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    await guard(req, ["BanGiamDoc"]);
    const sp = new URL(req.url).searchParams;
    return ok(await repo.dsNhatKy({
      q: (sp.get("q") ?? "").trim().slice(0, 50) || undefined,
      hanhDong: sp.get("hanhDong") || undefined,
      limit: Math.min(500, optInt(sp.get("limit")) ?? 200),
    }));
  } catch (e) {
    return fail(e);
  }
}
