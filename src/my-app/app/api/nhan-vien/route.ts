import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { guard } from "@/lib/auth";
import type { StaffRole } from "@/lib/types";

const STAFF_ROLES: StaffRole[] = ["PT", "LeTan", "NVBH"];

export async function GET(req: Request) {
  try {
    await guard(req, ["QuanLy"]);
    const params = new URL(req.url).searchParams;
    const role = params.get("vaiTro") as StaffRole | null;
    if (!role || !STAFF_ROLES.includes(role)) throw new AppError("Vai trò nhân viên không hợp lệ.");
    const q = (params.get("q") ?? "").trim().slice(0, 60) || undefined;
    return ok(await repo.timNhanVien(role, q));
  } catch (e) {
    return fail(e);
  }
}
