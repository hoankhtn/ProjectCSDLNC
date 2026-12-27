import { repo } from "@/lib/repo";
import { ok, fail, int, optInt, date, time } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard } from "@/lib/auth";
import { employeeForRole } from "@/lib/server/staff";
import { RE_DATE, toMinutes, todayLocal } from "@/lib/util";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["QuanLy", "PT", "HoiVien", "LeTan"]);
    const sp = new URL(req.url).searchParams;
    // Danh tinh lay tu phien dang nhap, khong tin tham so tu trinh duyet.
    let maHV = optInt(sp.get("maHV"));
    let maPT = optInt(sp.get("maPT"));
    const maCN = s.role === "LeTan" ? (await employeeForRole(s.nv, "LeTan")).maCN : undefined;
    if (s.role === "LeTan" && sp.has("maHV")) maHV = int(sp.get("maHV"), "Mã hội viên");
    if (s.role === "HoiVien") { maHV = s.hv ?? undefined; maPT = undefined; }
    if (s.role === "PT") { maPT = s.nv ?? undefined; maHV = undefined; }
    if (!maHV && !maPT && !maCN) throw new AppError("Cần chọn hội viên, PT hoặc chi nhánh để tra cứu lịch sử.");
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
    const s = await guard(req, ["QuanLy", "HoiVien", "LeTan"]);
    const b = await req.json().catch(() => ({}));
    const maCN = s.role === "LeTan" ? (await employeeForRole(s.nv, "LeTan")).maCN : int(b.maCN, "Mã chi nhánh");
    const input = {
      maPT: int(b.maPT, "Mã PT"),
      maHV: s.role === "HoiVien" ? int(s.hv, "Mã hội viên") : int(b.maHV, "Mã hội viên"),
      maCN,
      ngay: date(b.ngay, "Ngày"),
      gioBatDau: time(b.gioBatDau, "Giờ bắt đầu"),
      gioKetThuc: time(b.gioKetThuc, "Giờ kết thúc"),
    };
    if (s.role === "LeTan" && !(await repo.timPT({ maCN, ngay: input.ngay, q: String(input.maPT) })).some((pt) => pt.maPT === input.maPT)) {
      throw new AppError("PT không thuộc chi nhánh của lễ tân tại ngày đã chọn.", "forbidden");
    }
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
