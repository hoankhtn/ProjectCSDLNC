import { repo } from "@/lib/repo";
import { ok, fail, int, optInt } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit, guard, resolveBranchScope } from "@/lib/auth";
import { HINH_THUC_TT } from "@/lib/util";

export async function GET(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const sp = new URL(req.url).searchParams;
    const maCN = s.role === "BanGiamDoc" ? optInt(sp.get("maCN")) : resolveBranchScope(s, optInt(sp.get("maCN")));
    return ok(await repo.hoaDonGanDay({ maCN, limit: Math.min(100, optInt(sp.get("limit")) ?? 25) }));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await guard(req, ["BanGiamDoc", "QuanLyCN", "BanHang"]);
    const b = await req.json().catch(() => ({}));
    const maCN = resolveBranchScope(s, int(b.maCN, "Mã chi nhánh"));
    const maHV = int(b.maHV, "Mã hội viên");
    const hinhThuc = String(b.hinhThucThanhToan ?? "Tien mat") as (typeof HINH_THUC_TT)[number];
    if (!HINH_THUC_TT.includes(hinhThuc)) throw new AppError("Hình thức thanh toán chỉ nhận Tiền mặt, VNPay hoặc Thẻ.");
    const giamGia = Math.max(0, Number(b.giamGia ?? 0) || 0);
    // Neu BanGiamDoc khong gan maNV, lay nhan vien ban hang dau tien cua chi nhanh de lap hoa don
    let maNV = s.nv ?? 0;
    if (!maNV) {
      const nvs = await repo.dsNhanVien({ maCN, limit: 1 });
      maNV = nvs[0]?.maNV ?? 1;
    }
    if (b.loai === "sanPham") {
      const maSP = int(b.maSP, "Mã sản phẩm");
      const soLuong = int(b.soLuong, "Số lượng");
      const r = await repo.banSanPham({ maHV, maNV, maCN, maSP, soLuong, hinhThucThanhToan: hinhThuc, giamGia });
      await audit(s, "BAN_SAN_PHAM", "HOA_DON", r.maHD, `HV#${maHV} – SP#${maSP} ×${soLuong} – ${r.tongTien}đ (+${r.diemCong}đ)`);
      return ok(r, 201);
    }
    const maGoi = int(b.maGoi, "Mã gói");
    const r = await repo.thanhToanGoiTap({ maHV, maNV, maCN, maGoi, hinhThucThanhToan: hinhThuc, giamGia });
    await audit(s, "THANH_TOAN_GOI", "HOA_DON", r.maHD, `HV#${maHV} – Gói#${maGoi} – ${r.tongTien}đ (+${r.diemCong}đ)`);
    return ok(r, 201);
  } catch (e) {
    return fail(e);
  }
}
