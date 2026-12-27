import { AppError } from "./errors";
import type { Role } from "./types";

export const ROLE_SUFFIX: Record<Role, string> = {
  QuanLy: "QLCN",
  HoiVien: "HV",
  PT: "HLV",
  LeTan: "LT",
  NVBH: "NVBH",
};

export function usernameForRole(base: string, role: Role): string {
  const local = base.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,45}$/.test(local)) {
    throw new AppError("Tên đăng nhập cơ sở phải có 3–45 ký tự, chỉ gồm chữ thường, số, dấu . _ -.");
  }
  return `${local}@${ROLE_SUFFIX[role]}`;
}

export function normalizeUsername(username: string): string | null {
  const match = /^([a-z0-9._-]{3,45})@(QLCN|HV|HLV|LT|NVBH)$/i.exec(username.trim());
  return match ? `${match[1].toLowerCase()}@${match[2].toUpperCase()}` : null;
}
