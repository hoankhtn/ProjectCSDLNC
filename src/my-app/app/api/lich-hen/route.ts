import { repo } from "@/lib/repo";
import { ok, fail, int, optInt, date, time } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard, resolveBranchScope } from "@/lib/auth";
import { RE_DATE, toMinutes, todayLocal } from "@/lib/util";
import { ALL_ROLES } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ALL_ROLES);
    const sp = new URL(req.url).searchParams;
    let maHV = optInt(sp.get("maHV"));
    let maPT = optInt(sp.get("maPT"));
    let maCN = optInt(sp.get("maCN"));
    if (s.role === "HoiVien") { maHV = s.hv ?? undefined; maPT = undefined; maCN = undefined; }
    if (s.role === "PT") { maPT = s.nv ?? undefined; maHV = undefined; maCN = undefined; }
    if (["QuanLyCN", "LeTan", "BanHang"].includes(s.role)) { maCN = s.cn ?? undefined; }
    if (!maHV && !maPT && !maCN) throw new AppError("Cần chọn hội viên hoặc PT để tra cứu lịch sử.");
    const tt = sp.get("trangThai") ?? "";
    if (tt && !["DaDat", "DaHoanThanh", "DaHuy"].includes(tt)) throw new AppError("Trạng thái không hợp lệ.");
    const tu = sp.get("tu") ?? "";
    const den = sp.get("den") ?? "";
    if ((tu && !RE_DATE.test(tu)) || (den && !RE_DATE.test(den))) throw new AppError("Ngày lọc không hợp lệ.");
    const page = Math.max(1, optInt(sp.get("page")) ?? 1);
    const pageSize = Math.min(100, optInt(sp.get("pageSize")) ?? 15);
    return ok(await repo.lichSu({ maHV, maPT, maCN, trangThai: tt || undefined, tu: tu || undefined, den: den || undefined, page, pageSize }));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "LeTan", "HoiVien"]);
    const b = await req.json().catch(() => ({}));
    const reqCN = int(b.maCN, "Mã chi nhánh");
    const maCN = s.role === "HoiVien" ? reqCN : resolveBranchScope(s, reqCN);
    const input = {
      maPT: int(b.maPT, "Mã PT"),
      maHV: s.role === "HoiVien" ? int(s.hv, "Mã hội viên") : int(b.maHV, "Mã hội viên"),
      maCN,
      ngay: date(b.ngay, "Ngày"),
      gioBatDau: time(b.gioBatDau, "Giờ bắt đầu"),
      gioKetThuc: time(b.gioKetThuc, "Giờ kết thúc"),
    };
    const st = toMinutes(input.gioBatDau);
    const e = toMinutes(input.gioKetThuc);
    if (e <= st) throw new AppError("Giờ kết thúc phải sau giờ bắt đầu.");
    if (e - st < 15 || e - st > 180) throw new AppError("Một buổi PT kéo dài từ 15 phút đến 3 giờ.");
    if (input.ngay < todayLocal()) throw new AppError("Không thể đặt lịch trong quá khứ.");
    const cn = (await repo.chiNhanh()).find((c) => c.maCN === input.maCN);
    if (!cn) throw new AppError("Chi nhánh không tồn tại.", "notfound");
    if ((cn.gioMoCua && st < toMinutes(cn.gioMoCua)) || (cn.gioDongCua && e > toMinutes(cn.gioDongCua)))
      throw new AppError(`Khung giờ nằm ngoài giờ mở cửa của chi nhánh (${cn.gioMoCua}–${cn.gioDongCua}).`, "rule");
    const r = await repo.datLich(input);
    await audit(s, "DAT_LICH_PT", "LICH_HEN_PT", r.maLH, `HV#${input.maHV} – PT#${input.maPT} – CN#${input.maCN} – ${input.ngay} ${input.gioBatDau}-${input.gioKetThuc}`);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
