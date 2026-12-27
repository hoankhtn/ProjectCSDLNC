import { prisma } from "@/lib/prisma";
import { HttpError } from "./errors";
import { createInvoice, getMe, loadInventory } from "./sales";
import type { CreatedInvoice, OrderDetail, OrderRow, OrderStatus } from "@/lib/sales-types";

export const ORDER_STATUSES: OrderStatus[] = ["ChoXacNhan", "DaXacNhan", "DaHoanTat", "TuChoi"];
const num = (v: unknown) => Number(v ?? 0);

export function isOrderStatus(v: string | null | undefined): v is OrderStatus {
  return !!v && (ORDER_STATUSES as string[]).includes(v);
}

/* ---------- danh sách đơn của chi nhánh ---------- */
export async function listOrders(opts: { trangThai?: OrderStatus | null; maHV?: number | null }) {
  const me = await getMe();
  const [rows, grouped, inventory] = await Promise.all([
    prisma.donDatTruoc.findMany({
      where: {
        MaCN: me.maCN,
        ...(opts.trangThai ? { TrangThai: opts.trangThai } : {}),
        ...(opts.maHV ? { MaHV: opts.maHV } : {}),
      },
      include: { HoiVien: true, ChiTiet: { include: { SanPham: true } } },
      orderBy: [{ NgayDat: "desc" }, { MaDon: "desc" }],
      take: 100,
    }),
    prisma.donDatTruoc.groupBy({ by: ["TrangThai"], where: { MaCN: me.maCN }, _count: { _all: true } }),
    loadInventory(me.maCN),
  ]);
  const stock = new Map(inventory.map((i) => [i.maSP, i.ton]));

  const items: OrderRow[] = rows.map((o) => ({
    maDon: o.MaDon,
    ngayDat: o.NgayDat.toISOString(),
    trangThai: o.TrangThai as OrderStatus,
    maHV: o.MaHV,
    hoTen: o.HoiVien.HoTen,
    sanPham: o.ChiTiet.map((c) => `${c.SanPham.TenSP}${c.SoLuong > 1 ? ` ×${c.SoLuong}` : ""}`).join(", "),
    tong: o.ChiTiet.reduce((s, c) => s + num(c.SanPham.GiaBan) * c.SoLuong, 0),
    thieuHang: o.ChiTiet.some((c) => (stock.get(c.MaSP) ?? 0) < c.SoLuong),
  }));

  const counts: Record<OrderStatus, number> = { ChoXacNhan: 0, DaXacNhan: 0, DaHoanTat: 0, TuChoi: 0 };
  for (const g of grouped) if (isOrderStatus(g.TrangThai)) counts[g.TrangThai] = g._count._all;
  return { items, counts };
}

/* ---------- chi tiết một đơn ---------- */
export async function getOrder(maDon: number): Promise<OrderDetail> {
  const me = await getMe();
  const o = await prisma.donDatTruoc.findFirst({
    where: { MaDon: maDon, MaCN: me.maCN },
    include: { HoiVien: { include: { HangHoiVien: true } }, ChiTiet: { include: { SanPham: true }, orderBy: { MaSP: "asc" } } },
  });
  if (!o) throw new HttpError(404, "Không tìm thấy đơn đặt trước.");

  const inventory = await loadInventory(me.maCN);
  const stock = new Map(inventory.map((i) => [i.maSP, i.ton]));
  const lines = o.ChiTiet.map((c) => {
    const ton = stock.get(c.MaSP) ?? 0;
    const giaBan = num(c.SanPham.GiaBan);
    return {
      maSP: c.MaSP,
      code: "SP" + String(c.MaSP).padStart(3, "0"),
      ten: c.SanPham.TenSP,
      loai: c.SanPham.Loai ?? "",
      giaBan,
      soLuong: c.SoLuong,
      ton,
      du: ton >= c.SoLuong,
      thanhTien: giaBan * c.SoLuong,
    };
  });

  return {
    maDon: o.MaDon,
    ngayDat: o.NgayDat.toISOString(),
    trangThai: o.TrangThai as OrderStatus,
    lyDoTuChoi: o.LyDoTuChoi,
    maHD: o.MaHD,
    hoiVien: {
      maHV: o.MaHV,
      hoTen: o.HoiVien.HoTen,
      sdt: o.HoiVien.SDT,
      hang: o.HoiVien.HangHoiVien?.TenHang ?? null,
      diem: o.HoiVien.DiemLoyalty,
    },
    lines,
    tamTinh: lines.reduce((s, l) => s + l.thanhTien, 0),
    thieuHang: lines.some((l) => !l.du),
  };
}

/* ---------- xác nhận ---------- */
export async function confirmOrder(maDon: number) {
  const me = await getMe();
  const order = await getOrder(maDon);
  if (order.trangThai !== "ChoXacNhan") throw new HttpError(409, "Đơn này không còn ở trạng thái chờ xác nhận.");
  const thieu = order.lines.filter((l) => !l.du);
  if (thieu.length) {
    throw new HttpError(409, `Không đủ tồn kho để xác nhận: ${thieu.map((l) => `${l.ten} (cần ${l.soLuong}, còn ${l.ton})`).join("; ")}`);
  }
  // Điều kiện trạng thái nằm trong UPDATE để hai nhân viên bấm cùng lúc không xử lý trùng
  const n = await prisma.$executeRaw`
    UPDATE dbo.DON_DAT_TRUOC SET TrangThai = N'DaXacNhan', MaNVXuLy = ${me.maNV}, NgayXuLy = SYSDATETIME()
    WHERE MaDon = ${maDon} AND MaCN = ${me.maCN} AND TrangThai = N'ChoXacNhan'`;
  if (!n) throw new HttpError(409, "Đơn vừa được xử lý bởi người khác. Vui lòng tải lại trang.");
  return { maDon, trangThai: "DaXacNhan" as const };
}

/* ---------- từ chối / hủy ---------- */
export async function rejectOrder(maDon: number, lyDo: unknown) {
  const me = await getMe();
  const reason = String(lyDo ?? "").trim();
  if (!reason) throw new HttpError(400, "Vui lòng nhập lý do từ chối.");
  if (reason.length > 255) throw new HttpError(400, "Lý do tối đa 255 ký tự.");
  await getOrder(maDon); // 404 nếu đơn không thuộc chi nhánh này
  const n = await prisma.$executeRaw`
    UPDATE dbo.DON_DAT_TRUOC
    SET TrangThai = N'TuChoi', LyDoTuChoi = ${reason}, MaNVXuLy = ${me.maNV}, NgayXuLy = SYSDATETIME()
    WHERE MaDon = ${maDon} AND MaCN = ${me.maCN} AND TrangThai IN (N'ChoXacNhan', N'DaXacNhan')`;
  if (!n) throw new HttpError(409, "Đơn đã hoàn tất hoặc bị từ chối trước đó.");
  return { maDon, trangThai: "TuChoi" as const };
}

/* ---------- thu tiền khi khách nhận hàng -> lập hóa đơn thật ---------- */
export async function completeOrder(
  maDon: number,
  input: { hinhThuc?: string; giamGiaPhanTram?: number }
): Promise<CreatedInvoice> {
  const order = await getOrder(maDon);
  if (order.trangThai !== "DaXacNhan") throw new HttpError(409, "Chỉ thanh toán được đơn đã xác nhận.");
  return createInvoice(
    {
      maHV: order.hoiVien.maHV,
      hinhThuc: input.hinhThuc,
      giamGiaPhanTram: input.giamGiaPhanTram,
      items: order.lines.map((l) => ({ maSP: l.maSP, soLuong: l.soLuong })),
    },
    maDon
  );
}

export async function countPendingOrders() {
  const me = await getMe();
  return prisma.donDatTruoc.count({ where: { MaCN: me.maCN, TrangThai: "ChoXacNhan" } });
}
