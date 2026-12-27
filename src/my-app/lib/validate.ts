import { AppError } from "./errors";
import type { GoiInput } from "./types";
import { GOI_TRANG_THAI } from "./util";

export function validateGoi(b: Record<string, unknown>, partial: boolean): Partial<GoiInput> {
  const out: Partial<GoiInput> = {};
  const need = (k: string) => {
    if (!partial && b[k] === undefined) throw new AppError(`Thiếu trường ${k}.`);
    return b[k] !== undefined;
  };
  if (need("tenGoi")) {
    const v = String(b.tenGoi ?? "").trim();
    if (!v || v.length > 150) throw new AppError("Tên gói bắt buộc và tối đa 150 ký tự.");
    out.tenGoi = v;
  }
  if (need("loaiGoi")) {
    const v = String(b.loaiGoi ?? "").trim();
    if (!v || v.length > 50) throw new AppError("Loại gói bắt buộc và tối đa 50 ký tự.");
    out.loaiGoi = v;
  }
  if (need("thoiHanThang")) {
    const v = Number(b.thoiHanThang);
    if (!Number.isInteger(v) || v <= 0 || v > 60) throw new AppError("Thời hạn phải là số tháng nguyên từ 1 đến 60.");
    out.thoiHanThang = v;
  }
  if (need("soBuoiPT")) {
    const v = Number(b.soBuoiPT);
    if (!Number.isInteger(v) || v < 0 || v > 500) throw new AppError("Số buổi PT phải là số nguyên từ 0 đến 500.");
    out.soBuoiPT = v;
  }
  if (need("giaTien")) {
    const v = Number(b.giaTien);
    if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new AppError("Giá tiền không hợp lệ.");
    out.giaTien = v;
  }
  if (need("trangThai")) {
    const v = String(b.trangThai);
    if (v !== GOI_TRANG_THAI.dangBan && v !== GOI_TRANG_THAI.ngung) throw new AppError("Trạng thái gói không hợp lệ.");
    out.trangThai = v;
  }
  return out;
}
