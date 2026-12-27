import { repo } from "@/lib/repo";
import { ok, fail } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { HOME, audit, hashPassword, startSession, verifyPassword } from "@/lib/auth";
import { normalizeUsername } from "@/lib/usernames";

let dummy: Promise<string> | null = null; // so sanh gia khi khong co tai khoan => thoi gian phan hoi khong lo ten dang nhap ton tai

export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== req.headers.get("host")) throw new AppError("Yêu cầu không hợp lệ.", "forbidden");
    const b = await req.json().catch(() => ({}));
    const ten = normalizeUsername(String(b.tenDangNhap ?? ""));
    const pw = String(b.matKhau ?? "").slice(0, 100);
    if (!ten || !pw) throw new AppError("Nhập tên đăng nhập có hậu tố vai trò và mật khẩu.");
    const GENERIC = new AppError("Sai tên đăng nhập hoặc mật khẩu.", "auth");

    const acc = await repo.timTaiKhoan(ten);
    if (!acc) {
      await verifyPassword(pw, await (dummy ??= hashPassword("khong-ton-tai-1")));
      await audit(null, "DANG_NHAP_THAT_BAI", "TAI_KHOAN", undefined, "Tên đăng nhập không tồn tại", ten);
      throw GENERIC;
    }
    if (acc.dangKhoa) throw new AppError("Tài khoản tạm khóa 15 phút do nhập sai nhiều lần.", "auth");
    if (acc.trangThai !== "HoatDong") throw new AppError("Tài khoản đã bị khóa. Hãy liên hệ quản lý.", "auth");
    if (!(await verifyPassword(pw, acc.matKhauHash))) {
      await repo.dangNhapThatBai(acc.maTK);
      await audit({ tk: acc.maTK, tdn: acc.tenDangNhap, role: acc.vaiTro }, "DANG_NHAP_THAT_BAI", "TAI_KHOAN", acc.maTK, "Sai mật khẩu");
      throw GENERIC;
    }
    await repo.dangNhapThanhCong(acc.maTK);
    await startSession({ tk: acc.maTK, tdn: acc.tenDangNhap, role: acc.vaiTro, ten: acc.hoTen, nv: acc.maNV, hv: acc.maHV });
    await audit({ tk: acc.maTK, tdn: acc.tenDangNhap, role: acc.vaiTro }, "DANG_NHAP", "TAI_KHOAN", acc.maTK);
    return ok({ vaiTro: acc.vaiTro, home: HOME[acc.vaiTro] });
  } catch (e) {
    return fail(e);
  }
}
