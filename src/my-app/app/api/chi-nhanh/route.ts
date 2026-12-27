import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { guard } from "@/lib/auth";
import { employeeForRole } from "@/lib/server/staff";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const session = await guard(req, ["QuanLy", "PT", "HoiVien", "LeTan"]);
    const branches = await repo.chiNhanh();
    if (session.role === "LeTan") {
      const employee = await employeeForRole(session.nv, "LeTan");
      return ok(branches.filter((branch) => branch.maCN === employee.maCN));
    }
    return ok(branches);
  } catch (e) {
    return fail(e);
  }
}
