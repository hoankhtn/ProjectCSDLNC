import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { strip } from "@/lib/format";
import { HttpError } from "./errors";
import type {
  CreateInvoiceBody,
  CreatedInvoice,
  DashboardData,
  InventoryItem,
  InvoiceRow,
  MemberInfo,
  MemberPackage,
  Me,
  Pay,
  StockStatus,
} from "@/lib/sales-types";

const POINT_VND = Number(process.env.POINT_VND || 100000);
export const PAYMENT_METHODS = ["Tiền mặt", "VNPay", "Thẻ"];

const num = (v: unknown) => Number(v ?? 0);
const pad2 = (n: number) => String(n).padStart(2, "0");

function payInfo(raw: string | null): Pay {
  const s = strip(raw);
  if (s === "tien mat") return { text: "Tiền mặt", kind: "tienmat" };
  if (s === "vnpay") return { text: "VNPay", kind: "vnpay" };
  if (s === "the") return { text: "Thẻ", kind: "the" };
  if (s === "chuyen khoan") return { text: "Chuyển khoản", kind: "khac" };
  return { text: raw || "—", kind: "khac" };
}

const roleLabel = (chucVu: string | null) =>
  strip(chucVu).startsWith("nhan vien ban hang") ? "Nhân viên bán hàng" : chucVu ?? "";

function stockStatus(ton: number, min: number): StockStatus {
  if (ton <= 0) return "het";
  if (ton < min) return "sap_het";
  return "con";
}

/** Ngày hiện tại theo đồng hồ SQL Server (khớp SYSDATETIME() lúc ghi dữ liệu): yyyy-mm-dd */
export async function serverToday() {
  const [r] = await prisma.$queryRaw<{ d: string }[]>`
    SELECT CONVERT(varchar(10), CONVERT(date, SYSDATETIME()), 23) AS d`;
  return r.d;
}

/* ---------- nhân viên đăng nhập (bản mô phỏng: cố định 1 nhân viên) ---------- */
const meCache = new Map<string, Me>();

export async function getMe(): Promise<Me> {
  const session = await getSession();
  const rawConfiguredMaNV = process.env.DEMO_MA_NV;
  const configuredMaNV = rawConfiguredMaNV ? Number(rawConfiguredMaNV) : null;
  if (configuredMaNV !== null && (!Number.isSafeInteger(configuredMaNV) || configuredMaNV <= 0)) {
    throw new HttpError(500, "DEMO_MA_NV phải là mã nhân viên nguyên dương.");
  }
  const maNV = session?.role === "NVBH" ? session.nv : configuredMaNV;
  if (session?.role === "NVBH" && !maNV) throw new HttpError(403, "Tài khoản bán hàng chưa được liên kết với nhân viên.");
  const cacheKey = `${session?.role === "NVBH" ? "NVBH" : "DEMO"}:${maNV ?? 0}`;
  const cached = meCache.get(cacheKey);
  if (cached) return cached;
  const include = { ChiNhanh: true };
  const nv = maNV
    ? await prisma.nhanVien.findUnique({ where: { MaNV: maNV }, include })
    : await prisma.nhanVien.findFirst({ where: { HoTen: "Trần Minh Anh" }, include });
  if (!nv) {
    throw new HttpError(
      500,
      "Không tìm thấy nhân viên đăng nhập. Hãy chạy data/02_du_lieu_demo.sql hoặc đặt DEMO_MA_NV trong .env"
    );
  }
  if (session?.role === "NVBH" && !strip(nv.ChucVu).startsWith("nhan vien ban hang")) {
    throw new HttpError(403, "Tài khoản NVBH phải được liên kết với nhân viên bán hàng.");
  }
  const me = {
    maNV: nv.MaNV,
    hoTen: nv.HoTen,
    chucVu: roleLabel(nv.ChucVu),
    maCN: nv.MaCN,
    chiNhanh: { ma: nv.MaCN, ten: nv.ChiNhanh.TenCN, label: `${nv.ChiNhanh.TenCN} (CN${pad2(nv.MaCN)})` },
    pointVnd: POINT_VND,
  };
  meCache.set(cacheKey, me);
  return me;
}

/* ---------- tồn kho / sản phẩm của chi nhánh ---------- */
export async function loadInventory(maCN: number): Promise<InventoryItem[]> {
  const rows = await prisma.tonKho.findMany({
    where: { MaCN: maCN },
    include: { SanPham: true },
    orderBy: { MaSP: "asc" },
  });
  return rows.map((r) => {
    const ton = r.SoLuongTon;
    const min = r.SanPham.MucTonToiThieu;
    return {
      maSP: r.MaSP,
      code: "SP" + String(r.MaSP).padStart(3, "0"),
      ten: r.SanPham.TenSP,
      loai: r.SanPham.Loai ?? "",
      giaBan: num(r.SanPham.GiaBan),
      mucToiThieu: min,
      ton,
      trangThai: stockStatus(ton, min),
    };
  });
}

export async function getInventory() {
  const me = await getMe();
  const items = await loadInventory(me.maCN);
  return {
    items,
    summary: {
      matHang: items.length,
      sapHet: items.filter((i) => i.trangThai === "sap_het").length,
      het: items.filter((i) => i.trangThai === "het").length,
    },
  };
}

/* ---------- hóa đơn ---------- */
type InvoiceRaw = {
  maHD: number;
  ngayLap: Date;
  tong: unknown;
  giam: unknown;
  ht: string | null;
  hoTen: string;
  sanPham: string | null;
  goi: string | null;
};

export async function recentInvoices(opts: {
  maCN: number;
  since?: string;
  maHV?: number | null;
  limit: number;
}): Promise<InvoiceRow[]> {
  const since = opts.since ?? "1900-01-01T00:00:00";
  const byMember = opts.maHV ? Prisma.sql`AND h.MaHV = ${opts.maHV}` : Prisma.empty;
  const rows = await prisma.$queryRaw<InvoiceRaw[]>`
    SELECT TOP (${opts.limit}) h.MaHD AS maHD, h.NgayLap AS ngayLap, h.TongTien AS tong,
           h.GiamGiaPhanTram AS giam, h.HinhThucThanhToan AS ht, v.HoTen AS hoTen,
           (SELECT STRING_AGG(sp.TenSP, N', ') FROM dbo.CHI_TIET_HOA_DON_SP c
              JOIN dbo.SAN_PHAM sp ON sp.MaSP = c.MaSP WHERE c.MaHD = h.MaHD) AS sanPham,
           (SELECT STRING_AGG(g.TenGoi, N', ') FROM dbo.CHI_TIET_HOA_DON c2
              JOIN dbo.GOI_DICH_VU g ON g.MaGoi = c2.MaGoi WHERE c2.MaHD = h.MaHD) AS goi
    FROM dbo.HOA_DON h
    JOIN dbo.HOI_VIEN v ON v.MaHV = h.MaHV
    WHERE h.MaCN = ${opts.maCN}
      AND h.NgayLap >= CAST(${since} AS datetime2(0))
      ${byMember}
    ORDER BY h.NgayLap DESC, h.MaHD DESC`;
  return rows.map((r) => ({
    maHD: r.maHD,
    ngayLap: new Date(r.ngayLap).toISOString(),
    tong: num(r.tong),
    giam: num(r.giam),
    pay: payInfo(r.ht),
    hoTen: r.hoTen,
    sanPham: [r.sanPham, r.goi].filter(Boolean).join(", "),
  }));
}

export async function getInvoices(maHV: number | null, limit = 50) {
  const me = await getMe();
  return recentInvoices({ maCN: me.maCN, maHV, limit: Math.min(limit, 200) });
}

/** Mã hóa đơn kế tiếp (chỉ để hiển thị trên tiêu đề; mã thật do IDENTITY cấp khi lưu) */
export async function nextInvoiceId() {
  const [r] = await prisma.$queryRaw<{ cur: number }[]>`SELECT CAST(IDENT_CURRENT('dbo.HOA_DON') AS int) AS cur`;
  return num(r.cur) + 1;
}

/* ---------- trang chủ ---------- */
export async function getDashboard(): Promise<DashboardData> {
  const me = await getMe();
  const today = await serverToday();
  const start = `${today}T06:00:00`;
  const cn = me.maCN;

  const [byPay, byLoai, recent, inventory, donChoXacNhan] = await Promise.all([
    prisma.$queryRaw<{ ht: string | null; n: number; tong: unknown }[]>`
      SELECT HinhThucThanhToan AS ht, COUNT(*) AS n, ISNULL(SUM(TongTien), 0) AS tong
      FROM dbo.HOA_DON
      WHERE MaCN = ${cn} AND NgayLap >= CAST(${start} AS datetime2(0))
      GROUP BY HinhThucThanhToan`,
    prisma.$queryRaw<{ loai: string | null; sl: unknown }[]>`
      SELECT sp.Loai AS loai, SUM(c.SoLuong) AS sl
      FROM dbo.CHI_TIET_HOA_DON_SP c
      JOIN dbo.HOA_DON h ON h.MaHD = c.MaHD
      JOIN dbo.SAN_PHAM sp ON sp.MaSP = c.MaSP
      WHERE h.MaCN = ${cn} AND h.NgayLap >= CAST(${start} AS datetime2(0))
      GROUP BY sp.Loai
      ORDER BY SUM(c.SoLuong) DESC`,
    recentInvoices({ maCN: cn, since: start, limit: 5 }),
    loadInventory(cn),
    prisma.donDatTruoc.count({ where: { MaCN: cn, TrangThai: "ChoXacNhan" } }),
  ]);

  const methods = { tienMat: 0, vnpay: 0, the: 0 };
  let soHoaDon = 0;
  let doanhThu = 0;
  for (const r of byPay) {
    soHoaDon += num(r.n);
    doanhThu += num(r.tong);
    const k = payInfo(r.ht).kind;
    if (k === "tienmat") methods.tienMat += num(r.n);
    if (k === "vnpay") methods.vnpay += num(r.n);
    if (k === "the") methods.the += num(r.n);
  }
  const low = inventory.filter((i) => i.trangThai === "sap_het").sort((a, b) => a.ton - b.ton);

  return {
    ngay: today,
    doanhThu,
    soHoaDon,
    methods,
    spBan: byLoai.reduce((s, r) => s + num(r.sl), 0),
    topLoai: byLoai.length ? byLoai[0].loai : null,
    sapHet: low.length,
    donChoXacNhan,
    hoaDonGanDay: recent,
    sapHetList: low.slice(0, 5).map((i) => ({ ten: i.ten, ton: i.ton, mucToiThieu: i.mucToiThieu })),
  };
}

/* ---------- tra cứu hội viên ---------- */
export async function lookupMember(rawQuery: string): Promise<MemberInfo> {
  const q = rawQuery.trim();
  if (!q) throw new HttpError(400, "Vui lòng nhập số điện thoại, mã hội viên hoặc họ tên.");
  const include = { HangHoiVien: true };
  const compact = q.replace(/[\s.\-]/g, "");

  let hv = null;
  if (/^\d{9,12}$/.test(compact)) hv = await prisma.hoiVien.findFirst({ where: { SDT: compact }, include });
  if (!hv) {
    const m = compact.match(/^(?:HV)?(\d{1,8})$/i);
    if (m) hv = await prisma.hoiVien.findUnique({ where: { MaHV: Number(m[1]) }, include });
  }
  if (!hv) hv = await prisma.hoiVien.findFirst({ where: { HoTen: { contains: q } }, orderBy: { MaHV: "asc" }, include });
  if (!hv) throw new HttpError(404, "Không tìm thấy hội viên phù hợp.");

  const today = await serverToday();
  const [packs, bills] = await Promise.all([
    prisma.hocVienGoiTap.findMany({ where: { MaHV: hv.MaHV }, include: { GoiDichVu: true }, take: 50 }),
    prisma.hoaDon.findMany({ where: { MaHV: hv.MaHV }, orderBy: { NgayLap: "desc" }, take: 3 }),
  ]);

  const goi: MemberPackage[] = packs.map((p) => {
    const hetHan = p.NgayHetHan.toISOString().slice(0, 10);
    const loai = p.GoiDichVu.LoaiGoi ?? "";
    const isPT = strip(loai).startsWith("pt");
    if (p.TrangThai === "ConHieuLuc" && hetHan >= today) {
      return {
        ten: p.GoiDichVu.TenGoi,
        loai,
        hieuLuc: isPT
          ? `Còn ${p.SoBuoiPTConLai} buổi`
          : `Đến ${hetHan.slice(8, 10)}/${hetHan.slice(5, 7)}/${hetHan.slice(0, 4)}`,
        badge: { text: "Còn hạn", kind: "ok" },
        active: true,
        hetHan,
      };
    }
    const used = p.TrangThai === "HetBuoi";
    return {
      ten: p.GoiDichVu.TenGoi,
      loai,
      hieuLuc: used ? "Đã sử dụng" : "Đã hết hạn",
      badge: { text: used ? "Hết lượt" : "Hết hạn", kind: "off" },
      active: false,
      hetHan,
    };
  });
  goi.sort((a, b) => Number(b.active) - Number(a.active) || b.hetHan.localeCompare(a.hetHan));
  const hanGoiTap =
    goi
      .filter((g) => g.active)
      .map((g) => g.hetHan)
      .sort()
      .pop() ?? null;

  return {
    maHV: hv.MaHV,
    hoTen: hv.HoTen,
    sdt: hv.SDT,
    ngayDangKy: hv.NgayDangKy.toISOString(),
    hang: hv.HangHoiVien ? hv.HangHoiVien.TenHang : null,
    diem: hv.DiemLoyalty,
    chiTieuQuyDoi: hv.DiemLoyalty * POINT_VND,
    hanGoiTap,
    goi: goi.slice(0, 6),
    hoaDon: bills.map((b) => ({
      maHD: b.MaHD,
      ngayLap: b.NgayLap.toISOString(),
      tong: num(b.TongTien),
      pay: payInfo(b.HinhThucThanhToan),
    })),
  };
}

/* ---------- lập hóa đơn ---------- */
/**
 * Lập hóa đơn (trừ kho, tích điểm, cộng doanh thu) trong MỘT giao dịch.
 * `maDon`: nếu có, đơn đặt trước tương ứng phải đang ở trạng thái DaXacNhan và sẽ chuyển sang DaHoanTat.
 */
export async function createInvoice(body: Partial<CreateInvoiceBody>, maDon?: number): Promise<CreatedInvoice> {
  const me = await getMe();
  const { maHV, items, giamGiaPhanTram, hinhThuc } = body;

  if (typeof maHV !== "number" || !Number.isInteger(maHV)) throw new HttpError(400, "Vui lòng chọn hội viên.");
  if (!hinhThuc || !PAYMENT_METHODS.includes(hinhThuc)) throw new HttpError(400, "Hình thức thanh toán không hợp lệ.");
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, "Hóa đơn chưa có sản phẩm.");
  const pct = Math.min(100, Math.max(0, Number(giamGiaPhanTram) || 0));

  const qtyByProduct = new Map<number, number>();
  for (const it of items) {
    if (!Number.isInteger(it.maSP) || !Number.isInteger(it.soLuong) || it.soLuong < 1) {
      throw new HttpError(400, "Dòng sản phẩm không hợp lệ.");
    }
    qtyByProduct.set(it.maSP, (qtyByProduct.get(it.maSP) ?? 0) + it.soLuong);
  }

  return prisma.$transaction(async (tx) => {
    const hv = await tx.hoiVien.findUnique({ where: { MaHV: maHV } });
    if (!hv) throw new HttpError(404, "Hội viên không tồn tại.");

    const ids = [...qtyByProduct.keys()];
    const products = await tx.sanPham.findMany({ where: { MaSP: { in: ids } } });
    if (products.length !== ids.length) throw new HttpError(404, "Có sản phẩm không tồn tại.");

    // Giá lấy từ CSDL, không tin giá do trình duyệt gửi
    const lines = products.map((p) => {
      const soLuong = qtyByProduct.get(p.MaSP) ?? 0;
      const donGia = num(p.GiaBan);
      return { maSP: p.MaSP, ten: p.TenSP, soLuong, donGia, thanhTien: donGia * soLuong };
    });
    const tamTinh = lines.reduce((s, l) => s + l.thanhTien, 0);
    const tienGiam = Math.round((tamTinh * pct) / 100);
    const tong = tamTinh - tienGiam;
    const diem = Math.floor(tong / POINT_VND);

    // Trừ tồn kho (chỉ khi còn đủ)
    for (const l of lines) {
      const ok = await tx.$executeRaw`
        UPDATE dbo.TON_KHO SET SoLuongTon = SoLuongTon - ${l.soLuong}
        WHERE MaSP = ${l.maSP} AND MaCN = ${me.maCN} AND SoLuongTon >= ${l.soLuong}`;
      if (!ok) throw new HttpError(409, `Không đủ tồn kho: ${l.ten}`);
    }

    const [hd] = await tx.$queryRaw<{ maHD: number; ngayLap: string }[]>`
      INSERT INTO dbo.HOA_DON (NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan, GiamGiaPhanTram)
      OUTPUT INSERTED.MaHD AS maHD, CONVERT(varchar(19), INSERTED.NgayLap, 126) AS ngayLap
      VALUES (SYSDATETIME(), ${tong}, ${maHV}, ${me.maNV}, ${me.maCN}, ${hinhThuc}, ${pct})`;

    if (maDon !== undefined) {
      // Chỉ một người thanh toán được đơn này; người đến sau sẽ nhận 409 và toàn bộ giao dịch bị hoàn tác.
      const closed = await tx.donDatTruoc.updateMany({
        where: { MaDon: maDon, MaCN: me.maCN, MaHV: maHV, TrangThai: "DaXacNhan" },
        data: { TrangThai: "DaHoanTat", MaHD: hd.maHD },
      });
      if (closed.count !== 1) throw new HttpError(409, "Đơn không còn ở trạng thái đã xác nhận (có thể đã được xử lý).");
    }

    for (const l of lines) {
      await tx.chiTietHoaDonSP.create({
        data: { MaHD: hd.maHD, MaSP: l.maSP, SoLuong: l.soLuong, DonGia: l.donGia, ThanhTien: l.thanhTien },
      });
    }

    // Bảng tổng hợp doanh thu ngày (giống sp_ThanhToanGoiTap)
    const upd = await tx.$executeRaw`
      UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK, SERIALIZABLE)
      SET SoHoaDon = SoHoaDon + 1, DoanhThu = DoanhThu + ${tong}
      WHERE Ngay = CONVERT(date, SYSDATETIME()) AND MaCN = ${me.maCN}`;
    if (!upd) {
      await tx.$executeRaw`
        INSERT INTO dbo.TH_DOANH_THU_NGAY (Ngay, MaCN, SoHoaDon, DoanhThu)
        VALUES (CONVERT(date, SYSDATETIME()), ${me.maCN}, 1, ${tong})`;
    }

    // Tích điểm: trigger trg_LICH_SU_DIEM_CongDiem tự cộng HOI_VIEN.DiemLoyalty
    if (diem > 0) {
      await tx.$executeRaw`
        INSERT INTO dbo.LICH_SU_DIEM (ThoiDiem, DiemCong, MaHD, MaHV)
        VALUES (SYSDATETIME(), ${diem}, ${hd.maHD}, ${maHV})`;
    }
    await tx.$executeRaw`UPDATE dbo.HOI_VIEN SET TongChiTieuNam = TongChiTieuNam + ${tong} WHERE MaHV = ${maHV}`;
    const [after] = await tx.$queryRaw<{ diem: number }[]>`SELECT DiemLoyalty AS diem FROM dbo.HOI_VIEN WHERE MaHV = ${maHV}`;

    return {
      maHD: hd.maHD,
      ngayLap: hd.ngayLap,
      hoiVien: { maHV, hoTen: hv.HoTen },
      nhanVien: me.hoTen,
      chiNhanh: me.chiNhanh.label,
      lines,
      tamTinh,
      giamGiaPhanTram: pct,
      tienGiam,
      tong,
      hinhThuc,
      diemCong: diem,
      diemMoi: num(after.diem),
    };
  });
}
