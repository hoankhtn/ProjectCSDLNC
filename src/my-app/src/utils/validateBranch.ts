import type { Branch, BranchInput } from "../types/branch";

export type BranchField = keyof BranchInput;
export type BranchErrors = Partial<Record<BranchField, string>>;

export function validateBranch(
  input: BranchInput,
  existing: Branch[],
  editingCode?: string,
): BranchErrors {
  const errors: BranchErrors = {};
  const code = input.code.trim().toUpperCase();

  if (!code) errors.code = "Vui lòng nhập mã chi nhánh.";
  else if (!/^CN\d{2,}$/.test(code)) errors.code = "Mã chi nhánh phải có dạng CN01.";
  else if (existing.some((branch) => branch.code === code && branch.code !== editingCode)) {
    errors.code = "Mã chi nhánh này đã tồn tại.";
  }

  if (!input.name.trim()) errors.name = "Vui lòng nhập tên chi nhánh.";
  if (!input.address.trim()) errors.address = "Vui lòng nhập địa chỉ chi nhánh.";
  if (input.phone && !/^\d{9,11}$/.test(input.phone)) {
    errors.phone = "Số điện thoại phải gồm 9–11 chữ số.";
  }
  if (!input.openTime || !input.closeTime || input.closeTime <= input.openTime) {
    errors.closeTime = "Giờ đóng cửa phải sau giờ mở cửa.";
  }
  if (input.services.length === 0) errors.services = "Vui lòng chọn ít nhất một dịch vụ.";

  return errors;
}
