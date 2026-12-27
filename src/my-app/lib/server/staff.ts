import "server-only";
import { AppError } from "@/lib/errors";
import { repo } from "@/lib/repo";
import type { NhanVienTaiKhoan, StaffRole } from "@/lib/types";

export async function employeeForRole(maNV: number | null, role: StaffRole): Promise<NhanVienTaiKhoan> {
  if (!maNV) throw new AppError("Tài khoản chưa được liên kết với nhân viên.", "forbidden");
  const employee = await repo.nhanVienTheoMa(maNV);
  if (!employee || employee.vaiTro !== role) throw new AppError("Tài khoản không có nhân viên phù hợp với vai trò.", "forbidden");
  return employee;
}
