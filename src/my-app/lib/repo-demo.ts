// Che do demo: du lieu trong bo nho, chay khi chua cau hinh DB_SERVER / DB_CONNECTION_STRING.
// Mo phong day du 12 chi nhanh, 6 vai tro ERD, 2 cap Cong ty / Chi nhanh va ca 5 van de trong do an.
import type { Repo, LichSuFilter } from "./repo";
import { AppError, fromSql } from "./errors";
import { DICH_VU_YEU_CAU, GOI_TRANG_THAI, addDays, overlaps, periodRange, toMinutes, todayLocal } from "./util";
import { hashPassword } from "./password";
import type {
  BangLuongRow, ChiNhanh, ChiTietHoaHongRow, DichVuChiNhanh, GoiCuaToi, GoiDichVu, GoiInput,
  HoiVienProfile, KhungGio, LichHen, NhanVien, NhatKy, NhatKyDoiSoatRow, PT, SapHetHanRow,
  TaiKhoanDangNhap, ThietBi, CheckInRow, HoaDonGanDay,
} from "./types";

export const DEMO_PASSWORD = "Demo@12345";

type Hang = { maHang: number; tenHang: string; nguongChiTieuToiThieu: number };
type Goi = { maGoi: number; tenGoi: string; loaiGoi: string; thoiHanThang: number; soBuoiPT: number; giaTien: number; trangThai: string };
type HVGoi = { maHVGoi: number; maHV: number; maGoi: number; ngayBatDau: string; ngayHetHan: string; soBuoiPTConLai: number; trangThai: string };
type LH = { maLH: number; maPT: number; maHV: number; maCN: number; ngay: string; gioBatDau: string; gioKetThuc: string; trangThai: string };
type HVRec = {
  maHV: number; hoTen: string; sdt: string; email: string; cccd: string;
  gioiTinh: string; ngaySinh: string; ngayDangKy: string;
  tongChiTieuNam: number; maHang: number; diemLoyalty: number;
};
type NVRec = {
  maNV: number; maCN: number; hoTen: string; sdt: string; chucVu: string;
  ngayVaoLam: string; trangThai: string; luongCoBan: number;
};
type LSCT = { maNV: number; ngayBatDau: string; ngayKetThuc: string | null; maCN: number; chucVu: string };
type LSL = { maNV: number; ngayHieuLuc: string; ngayHetHieuLuc: string | null; mucLuong: number };
type HHPT = { maChinhSach: number; mucHoaHongBuoi: number; ngayHieuLuc: string };
type BLT = { maNV: number; thang: number; nam: number; luongCoBan: number; tongHoaHong: number; tongThucLanh: number };
type CTHH = { maNV: number; thang: number; nam: number; maCN: number; maChinhSach: number; soBuoi: number; donGia: number; thanhTien: number };
type SPRec = { maSP: number; tenSP: string; loai: string; giaBan: number; mucTonToiThieu: number };
type TonKhoRec = { maSP: number; maCN: number; soLuongTon: number };
type HDRec = { maHD: number; ngayLap: string; tongTien: number; maHV: number; maNV: number; maCN: number; hinhThucThanhToan: string; noiDung: string };
type CTHDRec = { maHD: number; maGoi: number; maHVGoi: number | null; soLuong: number; donGia: number; giamGia: number; tongTien: number };
type CTHDSPRec = { maHD: number; maSP: number; soLuong: number; donGia: number; giamGia: number; tongTien: number };
type LSDiemRec = { maLS: number; thoiDiem: string; diemCong: number; maHD: number | null; maHV: number };
type CheckInRec = { maCheckIn: number; maHV: number; maTB: number; maCN: number; thoiGianVao: string; thoiGianRa: string | null };
type DanhGiaRec = { maLH: number; maHV: number; maPT: number; soSao: number; nhanXet: string | null; ngayDanhGia: string };
type DoanhThuNgayRec = { ngay: string; maCN: number; soHoaDon: number; doanhThu: number };
type DoiSoatRec = {
  maDoiSoat: number; thoiDiem: string; maHV: number; chiTieuCu: number; chiTieuMoi: number;
  diemCu: number; diemMoi: number; maHangCu: number | null; maHangMoi: number | null; ghiChu: string | null;
};

type Store = {
  cn: ChiNhanh[];
  dv: { maDV: number; tenDV: string; loaiDV: string }[];
  cnDv: Set<string>;
  hang: Hang[];
  goi: Goi[];
  sp: SPRec[];
  tonKho: TonKhoRec[];
  tb: { maTB: number; maCN: number; tenTB: string; loaiTB: string }[];
  hv: HVRec[];
  hvGoi: HVGoi[];
  nv: NVRec[];
  lsct: LSCT[];
  lsl: LSL[];
  hhpt: HHPT[];
  blt: BLT[];
  cthh: CTHH[];
  lh: LH[];
  danhGia: DanhGiaRec[];
  hd: HDRec[];
  cthd: CTHDRec[];
  cthdSp: CTHDSPRec[];
  lsDiem: LSDiemRec[];
  checkIn: CheckInRec[];
  dtNgay: Map<string, DoanhThuNgayRec>;
  doiSoat: DoiSoatRec[];
  seq: { lh: number; goi: number; hvGoi: number; hd: number; lsDiem: number; ci: number; ds: number; tk: number; nk: number };
  tk: TaiKhoanDangNhap[] | null;
  nk: NhatKy[];
};

const g = globalThis as unknown as { __fitlifeDemo?: Store };
const ci = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
const nowStr = () => {
  const d = new Date();
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

function tierFor(hang: Hang[], tongChiTieu: number): Hang {
  const sorted = [...hang].sort((a, b) => b.nguongChiTieuToiThieu - a.nguongChiTieuToiThieu);
  return sorted.find((h) => h.nguongChiTieuToiThieu <= tongChiTieu) ?? sorted[sorted.length - 1];
}

function addDtNgay(m: Store, ngay: string, maCN: number, tien: number) {
  const k = `${ngay}:${maCN}`;
  const ex = m.dtNgay.get(k);
  if (ex) { ex.soHoaDon += 1; ex.doanhThu += tien; }
  else m.dtNgay.set(k, { ngay, maCN, soHoaDon: 1, doanhThu: tien });
}

function getCnAt(m: Store, maNV: number, ngay: string): LSCT | null {
  return m.lsct.find((x) => x.maNV === maNV && x.ngayBatDau <= ngay && (!x.ngayKetThuc || x.ngayKetThuc >= ngay)) ?? null;
}

function getLuongAt(m: Store, maNV: number, ngay: string): number {
  return m.lsl.find((x) => x.maNV === maNV && x.ngayHieuLuc <= ngay && (!x.ngayHetHieuLuc || x.ngayHetHieuLuc >= ngay))?.mucLuong ?? 0;
}

function getHhAt(m: Store, ngay: string): HHPT | null {
  const sorted = [...m.hhpt].sort((a, b) => b.ngayHieuLuc.localeCompare(a.ngayHieuLuc));
  return sorted.find((x) => x.ngayHieuLuc <= ngay) ?? null;
}

function computePayrollInPlace(m: Store, thang: number, nam: number): { soBangLuong: number; soDongHoaHong: number; tongBuoiPT: number; tongHoaHong: number } {
  const pad = (x: number) => String(x).padStart(2, "0");
  const dauThang = `${nam}-${pad(thang)}-01`;
  const last = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
  const cuoiThang = `${nam}-${pad(thang)}-${pad(last)}`;

  m.cthh = m.cthh.filter((x) => !(x.thang === thang && x.nam === nam));
  m.blt = m.blt.filter((x) => !(x.thang === thang && x.nam === nam));

  const hhMap = new Map<string, CTHH>();
  let tongBuoiPT = 0;
  let tongHoaHong = 0;
  for (const l of m.lh) {
    if (l.trangThai !== "DaHoanThanh" || l.ngay < dauThang || l.ngay > cuoiThang) continue;
    const ct = getCnAt(m, l.maPT, l.ngay);
    const cs = getHhAt(m, l.ngay);
    if (!ct || !cs) continue;
    const key = `${l.maPT}:${ct.maCN}:${cs.maChinhSach}`;
    const ex = hhMap.get(key);
    if (ex) { ex.soBuoi += 1; ex.thanhTien = ex.soBuoi * ex.donGia; }
    else hhMap.set(key, { maNV: l.maPT, thang, nam, maCN: ct.maCN, maChinhSach: cs.maChinhSach, soBuoi: 1, donGia: cs.mucHoaHongBuoi, thanhTien: cs.mucHoaHongBuoi });
    tongBuoiPT += 1;
    tongHoaHong += cs.mucHoaHongBuoi;
  }

  const newCthh = Array.from(hhMap.values());
  m.cthh.push(...newCthh);

  let soBangLuong = 0;
  for (const nv of m.nv) {
    const activeInMonth = m.lsct.some((ct) => ct.maNV === nv.maNV && ct.ngayBatDau <= cuoiThang && (!ct.ngayKetThuc || ct.ngayKetThuc >= dauThang));
    if (!activeInMonth) continue;
    const lcb = getLuongAt(m, nv.maNV, cuoiThang) || nv.luongCoBan;
    const hh = newCthh.filter((c) => c.maNV === nv.maNV).reduce((s, c) => s + c.thanhTien, 0);
    m.blt.push({ maNV: nv.maNV, thang, nam, luongCoBan: lcb, tongHoaHong: hh, tongThucLanh: lcb + hh });
    soBangLuong += 1;
  }
  return { soBangLuong, soDongHoaHong: newCthh.length, tongBuoiPT, tongHoaHong };
}

function seed(): Store {
  const today = todayLocal();
  const [curY, curM] = today.split("-").map(Number);
  const pad = (x: number) => String(x).padStart(2, "0");
  let s = 42;
  const rnd = (n: number) => { s = (s * 9301 + 49297) % 233280; return Math.floor((s / 233280) * n); };

  // 12 chi nhanh dung theo mo ta FitLife Hub & DATA.sql
  const cn: ChiNhanh[] = [
    ["Quận 1", "Quận 1, TP. Hồ Chí Minh", "02838200001"],
    ["Thủ Đức", "Thủ Đức, TP. Hồ Chí Minh", "02838200002"],
    ["Bình Thạnh", "Bình Thạnh, TP. Hồ Chí Minh", "02838200003"],
    ["Tân Bình", "Tân Bình, TP. Hồ Chí Minh", "02838200004"],
    ["Đà Nẵng", "Hải Châu, Đà Nẵng", "02363820001"],
    ["Hải Phòng", "Ngô Quyền, Hải Phòng", "02253820001"],
    ["Hà Nội 1", "Cầu Giấy, Hà Nội", "02438200001"],
    ["Hà Nội 2", "Ba Đình, Hà Nội", "02438200002"],
    ["Cần Thơ", "Ninh Kiều, Cần Thơ", "02923820001"],
    ["Nha Trang", "Nha Trang, Khánh Hòa", "02583820001"],
    ["Huế", "TP. Huế", "02343820001"],
    ["Biên Hòa", "Biên Hòa, Đồng Nai", "02513820001"],
  ].map(([t, d, p], i) => ({ maCN: i + 1, tenCN: `FitLife Hub - ${t}`, diaChi: d, sdt: p, gioMoCua: "05:30", gioDongCua: "22:00" }));

  const dvNames: [string, string][] = [
    ["Gym", "Tập luyện"], ["Yoga", "Tập luyện"], ["GroupX", "Tập luyện"],
    ["Huan luyen vien ca nhan", "PT"], ["Spa", "Thư giãn"], ["Sauna", "Thư giãn"],
    ["Zumba", "Tập luyện"], ["Boxing", "Tập luyện"], ["Locker", "Tiện ích"], ["Massage", "Thư giãn"],
  ];
  const dv = dvNames.map(([tenDV, loaiDV], i) => ({ maDV: i + 1, tenDV, loaiDV }));
  const cnDv = new Set<string>();
  cn.forEach((c) => dv.forEach((d) => {
    if (c.maCN === 7 && (d.tenDV === "Spa" || d.tenDV === "Yoga")) return;
    cnDv.add(`${c.maCN}:${d.maDV}`);
  }));

  // 3 hang theo yeu cau de bai & Bao cao GD2
  const hang: Hang[] = [
    { maHang: 1, tenHang: "Silver", nguongChiTieuToiThieu: 0 },
    { maHang: 2, tenHang: "Gold", nguongChiTieuToiThieu: 10000000 },
    { maHang: 3, tenHang: "Platinum", nguongChiTieuToiThieu: 25000000 },
  ];

  const goiRaw: [string, string, number, number, number][] = [
    ["Gym cơ bản 3 tháng", "Gym", 3, 0, 1500000],
    ["Gym 6 tháng", "Gym", 6, 4, 2800000],
    ["Gym 12 tháng", "Gym", 12, 8, 5200000],
    ["Yoga 3 tháng", "Yoga", 3, 0, 1800000],
    ["GroupX 6 tháng", "GroupX", 6, 0, 2900000],
    ["PT 1-1 gói 10 buổi", "PT", 3, 10, 4200000],
    ["PT 1-1 gói 20 buổi", "PT", 6, 20, 7800000],
    ["Spa/Sauna 10 lần", "Spa", 3, 0, 2100000],
    ["Gym Premium 12 tháng", "Premium", 12, 12, 9500000],
    ["Vé Spa lẻ", "Spa", 1, 0, 350000],
  ];
  const goi: Goi[] = goiRaw.map(([tenGoi, loaiGoi, thoiHanThang, soBuoiPT, giaTien], i) => ({
    maGoi: i + 1, tenGoi, loaiGoi, thoiHanThang, soBuoiPT, giaTien, trangThai: GOI_TRANG_THAI.dangBan,
  }));

  const spRaw: [string, string, number, number][] = [
    ["Whey Protein Gold 2kg", "Thuc pham bo sung", 1450000, 12],
    ["BCAA Energy 30 lần", "Thuc pham bo sung", 590000, 10],
    ["Creatine Monohydrate 300g", "Thuc pham bo sung", 420000, 10],
    ["Pre-Workout C4", "Thuc pham bo sung", 680000, 8],
    ["Thanh Protein Bar (hộp 12)", "Thuc pham bo sung", 390000, 15],
    ["Bình lắc Shaker 700ml", "Phu kien", 160000, 20],
    ["Thảm Yoga TPE 8mm", "Phu kien", 350000, 12],
    ["Găng tay tập gym Pro", "Phu kien", 250000, 15],
    ["Đai lưng nâng tạ da", "Phu kien", 720000, 6],
    ["Dây kháng lực Mini Band", "Phu kien", 190000, 15],
    ["Áo thun thể thao Dry-Fit", "Do tap", 290000, 15],
    ["Khăn tập Microfiber", "Do tap", 120000, 20],
  ];
  const sp: SPRec[] = spRaw.map(([tenSP, loai, giaBan, mucTonToiThieu], i) => ({
    maSP: i + 1, tenSP, loai, giaBan, mucTonToiThieu,
  }));

  const tonKho: TonKhoRec[] = [];
  cn.forEach((c) => sp.forEach((p) => {
    const low = (c.maCN + p.maSP) % 7 === 0;
    tonKho.push({ maSP: p.maSP, maCN: c.maCN, soLuongTon: low ? Math.max(0, p.mucTonToiThieu - 2 - (p.maSP % 5)) : 18 + rnd(60) });
  }));

  // 2 thiet bi/cua kiem soat cho moi chi nhanh
  const tb: Store["tb"] = [];
  cn.forEach((c) => {
    tb.push({ maTB: (c.maCN - 1) * 2 + 1, maCN: c.maCN, tenTB: `Cổng QR A - ${c.tenCN.replace("FitLife Hub - ", "")}`, loaiTB: "QR Gate" });
    tb.push({ maTB: (c.maCN - 1) * 2 + 2, maCN: c.maCN, tenTB: `Cổng Thẻ B - ${c.tenCN.replace("FitLife Hub - ", "")}`, loaiTB: "RFID Gate" });
  });

  const ho = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi"];
  const dem = ["Văn", "Thị", "Minh", "Thanh", "Quốc", "Ngọc", "Hữu", "Gia"];
  const ten = ["An", "Bình", "Châu", "Dũng", "Giang", "Hà", "Khoa", "Lan", "Minh", "Nam", "Oanh", "Phúc", "Quân", "Sơn", "Trang", "Uyên", "Việt", "Yến"];
  const nm = (i: number) => `${ho[i % 8]} ${dem[(i * 3) % 8]} ${ten[(i * 7) % 18]}`;

  // Nhan vien theo dung 4 chuc vu trong ERD: Quan ly chi nhanh, Le tan, Nhan vien ban hang, PT
  const nv: NVRec[] = [];
  const lsct: LSCT[] = [];
  const lsl: LSL[] = [];
  // 12 Quan ly chi nhanh (1..12)
  for (let i = 1; i <= 12; i++) {
    nv.push({ maNV: i, maCN: i, hoTen: `QL ${nm(i + 1)}`, sdt: `0901${String(100000 + i).slice(1)}`, chucVu: "Quan ly chi nhanh", ngayVaoLam: "2024-01-10", trangThai: "Dang lam", luongCoBan: 18000000 });
    lsct.push({ maNV: i, ngayBatDau: "2024-01-10", ngayKetThuc: null, maCN: i, chucVu: "Quan ly chi nhanh" });
    lsl.push({ maNV: i, ngayHieuLuc: "2024-01-10", ngayHetHieuLuc: "2025-12-31", mucLuong: 16500000 });
    lsl.push({ maNV: i, ngayHieuLuc: "2026-01-01", ngayHetHieuLuc: null, mucLuong: 18000000 });
  }
  // 12 Le tan (21..32)
  for (let i = 0; i < 12; i++) {
    const id = 21 + i;
    const cnId = i + 1;
    nv.push({ maNV: id, maCN: cnId, hoTen: `LT ${nm(id)}`, sdt: `0902${String(100000 + id).slice(1)}`, chucVu: "Le tan", ngayVaoLam: "2024-03-01", trangThai: "Dang lam", luongCoBan: 9000000 });
    lsct.push({ maNV: id, ngayBatDau: "2024-03-01", ngayKetThuc: null, maCN: cnId, chucVu: "Le tan" });
    lsl.push({ maNV: id, ngayHieuLuc: "2024-03-01", ngayHetHieuLuc: null, mucLuong: 9000000 });
  }
  // 12 Nhan vien ban hang (51..62)
  for (let i = 0; i < 12; i++) {
    const id = 51 + i;
    const cnId = i + 1;
    nv.push({ maNV: id, maCN: cnId, hoTen: `BH ${nm(id)}`, sdt: `0903${String(100000 + id).slice(1)}`, chucVu: "Nhan vien ban hang", ngayVaoLam: "2024-04-01", trangThai: "Dang lam", luongCoBan: 9500000 });
    lsct.push({ maNV: id, ngayBatDau: "2024-04-01", ngayKetThuc: null, maCN: cnId, chucVu: "Nhan vien ban hang" });
    lsl.push({ maNV: id, ngayHieuLuc: "2024-04-01", ngayHetHieuLuc: null, mucLuong: 9500000 });
  }
  // 24 PT (101..124) - 2 PT moi chi nhanh; PT 101 co lich su dieu chuyen giua thang hien tai de minh chung NS1e & NS3c!
  const midMonth = `${curY}-${pad(curM)}-15`;
  const prevDay = addDays(midMonth, -1);
  for (let i = 0; i < 24; i++) {
    const id = 101 + i;
    const cnId = (i % 12) + 1;
    const lcb = 10000000 + (i % 4) * 500000;
    nv.push({ maNV: id, maCN: cnId, hoTen: `PT ${nm(id + 5)}`, sdt: `0909${String(100000 + id).slice(1)}`, chucVu: "PT", ngayVaoLam: "2024-01-15", trangThai: "Dang lam", luongCoBan: lcb });
    if (id === 101) {
      // PT 101 tung o CN2, chuyen sang CN1 ngay 15 thang nay
      lsct.push({ maNV: id, ngayBatDau: "2024-01-15", ngayKetThuc: "2025-08-31", maCN: 3, chucVu: "PT" });
      lsct.push({ maNV: id, ngayBatDau: "2025-09-01", ngayKetThuc: prevDay, maCN: 2, chucVu: "PT" });
      lsct.push({ maNV: id, ngayBatDau: midMonth, ngayKetThuc: null, maCN: 1, chucVu: "PT" });
    } else if (id === 102) {
      lsct.push({ maNV: id, ngayBatDau: "2024-01-15", ngayKetThuc: prevDay, maCN: 1, chucVu: "PT" });
      lsct.push({ maNV: id, ngayBatDau: midMonth, ngayKetThuc: null, maCN: 2, chucVu: "PT" });
    } else if (i % 5 === 0) {
      const oldCn = ((cnId + 3) % 12) + 1;
      lsct.push({ maNV: id, ngayBatDau: "2024-01-15", ngayKetThuc: prevDay, maCN: oldCn, chucVu: "PT" });
      lsct.push({ maNV: id, ngayBatDau: midMonth, ngayKetThuc: null, maCN: cnId, chucVu: "PT" });
    } else {
      lsct.push({ maNV: id, ngayBatDau: "2024-01-15", ngayKetThuc: null, maCN: cnId, chucVu: "PT" });
    }
    lsl.push({ maNV: id, ngayHieuLuc: "2024-01-15", ngayHetHieuLuc: "2025-06-30", mucLuong: lcb - 1000000 });
    lsl.push({ maNV: id, ngayHieuLuc: "2025-07-01", ngayHetHieuLuc: null, mucLuong: lcb });
  }

  // 3 phien ban chinh sach hoa hong PT theo Bao cao GD2 (doi giua thang 3/2026)
  const hhpt: HHPT[] = [
    { maChinhSach: 1, mucHoaHongBuoi: 150000, ngayHieuLuc: "2024-01-01" },
    { maChinhSach: 2, mucHoaHongBuoi: 180000, ngayHieuLuc: "2025-07-01" },
    { maChinhSach: 3, mucHoaHongBuoi: 200000, ngayHieuLuc: "2026-03-15" },
  ];

  // 96 Hoi vien
  const hv: HVRec[] = Array.from({ length: 96 }, (_, i) => {
    const id = i + 1;
    const spend = 0; // se duoc tinh dong bo tu hoa don ben duoi
    return {
      maHV: id,
      hoTen: nm(i + 11),
      sdt: `08${String(10000000 + i * 7919).slice(0, 8)}`,
      email: `hv${id}@fitlife.test`,
      cccd: String(79090000000 + id).padStart(12, "0"),
      gioiTinh: id % 2 === 0 ? "Nam" : "Nữ",
      ngaySinh: `${1985 + (i % 20)}-${pad((i % 12) + 1)}-${pad((i % 28) + 1)}`,
      ngayDangKy: addDays(today, -(30 + rnd(500))),
      tongChiTieuNam: spend,
      maHang: 1,
      diemLoyalty: 0,
    };
  });

  // Goi tap + Hoa don + Tong hop doanh thu + Lich su diem
  const hvGoi: HVGoi[] = [];
  const hd: HDRec[] = [];
  const cthd: CTHDRec[] = [];
  const cthdSp: CTHDSPRec[] = [];
  const lsDiem: LSDiemRec[] = [];
  const dtNgay = new Map<string, DoanhThuNgayRec>();
  let hvGoiId = 1, hdId = 1, lsId = 1;
  const hinhThuc = ["Tien mat", "VNPay", "The"];

  // Seed lich su 180 ngay (6 thang gan nhat) cho 12 chi nhanh
  for (let i = 0; i < hv.length; i++) {
    const h = hv[i];
    const mg = (i % goi.length) + 1;
    const gd = goi[mg - 1];
    const active = i % 5 !== 4;
    const exp = active ? addDays(today, i < 18 ? rnd(7) : 15 + rnd(90)) : addDays(today, -(5 + rnd(120)));
    const start = addDays(exp, -gd.thoiHanThang * 30);
    const cnId = (i % 12) + 1;
    hvGoi.push({
      maHVGoi: hvGoiId, maHV: h.maHV, maGoi: mg, ngayBatDau: start, ngayHetHan: exp,
      soBuoiPTConLai: active && gd.soBuoiPT ? 2 + rnd(gd.soBuoiPT) : 0, trangThai: active ? "ConHieuLuc" : "HetHan",
    });

    const hdDate = addDays(today, -(rnd(170)));
    const tien = gd.giaTien;
    const diem = Math.floor(tien / 100000);
    hd.push({
      maHD: hdId, ngayLap: `${hdDate} ${pad(9 + rnd(11))}:${pad(rnd(59))}:00`, tongTien: tien,
      maHV: h.maHV, maNV: 50 + cnId, maCN: cnId, hinhThucThanhToan: hinhThuc[i % 3], noiDung: gd.tenGoi,
    });
    cthd.push({ maHD: hdId, maGoi: mg, maHVGoi: hvGoiId, soLuong: 1, donGia: tien, giamGia: 0, tongTien: tien });
    lsDiem.push({ maLS: lsId++, thoiDiem: `${hdDate} 12:00:00`, diemCong: diem, maHD: hdId, maHV: h.maHV });
    addDtNgay( { dtNgay } as Store, hdDate, cnId, tien);
    h.tongChiTieuNam += tien;
    h.diemLoyalty += diem;
    hdId++;
    hvGoiId++;

    // Them hoa don thu 2-3 de mot so hoi vien dat Gold / Platinum
    if (i % 3 === 0) {
      const extraCount = i % 9 === 0 ? 3 : 2;
      for (let e = 0; e < extraCount; e++) {
        const emg = e === 0 ? 9 : 7;
        const egd = goi[emg - 1];
        const eDate = addDays(today, -(1 + rnd(160)));
        const eCn = ((cnId + e) % 12) + 1;
        const eTien = egd.giaTien;
        const eDiem = Math.floor(eTien / 100000);
        hd.push({
          maHD: hdId, ngayLap: `${eDate} ${pad(10 + rnd(10))}:${pad(rnd(59))}:00`, tongTien: eTien,
          maHV: h.maHV, maNV: 50 + eCn, maCN: eCn, hinhThucThanhToan: hinhThuc[(i + e) % 3], noiDung: egd.tenGoi,
        });
        cthd.push({ maHD: hdId, maGoi: emg, maHVGoi: null, soLuong: 1, donGia: eTien, giamGia: 0, tongTien: eTien });
        lsDiem.push({ maLS: lsId++, thoiDiem: `${eDate} 15:00:00`, diemCong: eDiem, maHD: hdId, maHV: h.maHV });
        addDtNgay({ dtNgay } as Store, eDate, eCn, eTien);
        h.tongChiTieuNam += eTien;
        h.diemLoyalty += eDiem;
        hdId++;
      }
    }

    // Them hoa don mua san pham ban le de co thong ke san pham ban chay tai chi nhanh
    if (i % 2 === 0) {
      const pRec = sp[(i + rnd(sp.length)) % sp.length];
      const qty = 1 + (i % 3);
      const pDate = addDays(today, -(rnd(45)));
      const pTien = pRec.giaBan * qty;
      const pDiem = Math.floor(pTien / 100000);
      hd.push({
        maHD: hdId, ngayLap: `${pDate} ${pad(11 + rnd(9))}:${pad(rnd(59))}:00`, tongTien: pTien,
        maHV: h.maHV, maNV: 50 + cnId, maCN: cnId, hinhThucThanhToan: hinhThuc[(i + 1) % 3], noiDung: `${pRec.tenSP} ×${qty}`,
      });
      cthdSp.push({ maHD: hdId, maSP: pRec.maSP, soLuong: qty, donGia: pRec.giaBan, giamGia: 0, tongTien: pTien });
      lsDiem.push({ maLS: lsId++, thoiDiem: `${pDate} 18:00:00`, diemCong: pDiem, maHD: hdId, maHV: h.maHV });
      addDtNgay({ dtNgay } as Store, pDate, cnId, pTien);
      h.tongChiTieuNam += pTien;
      h.diemLoyalty += pDiem;
      hdId++;
    }
  }

  // Co tinh tao 1 hoi vien co chi tieu bi lech de demo nut sp_DoiSoatDem
  hv[4].tongChiTieuNam += 2500000;
  // Cap nhat MaHang theo nguong
  hv.forEach((h) => { h.maHang = tierFor(hang, h.tongChiTieuNam).maHang; });

  // Dam bao HV #1 va #2 co goi PT con nhieu buoi
  hvGoi.push({ maHVGoi: hvGoiId++, maHV: 1, maGoi: 7, ngayBatDau: addDays(today, -15), ngayHetHan: addDays(today, 165), soBuoiPTConLai: 14, trangThai: "ConHieuLuc" });
  hvGoi.push({ maHVGoi: hvGoiId++, maHV: 2, maGoi: 6, ngayBatDau: addDays(today, -10), ngayHetHan: addDays(today, 80), soBuoiPTConLai: 8, trangThai: "ConHieuLuc" });

  // Lich hen PT: tao cac buoi hoan thanh trong thang hien tai & thang truoc (bao gom PT 101 truoc/sau ngay dieu chuyen 15!)
  const lh: LH[] = [];
  const danhGia: DanhGiaRec[] = [];
  let lhId = 1;
  const dummyStore = { lsct } as Store;
  // PT 101: 3 buoi truoc ngay 15 (tai CN 2) + 3 buoi tu ngay 15 (tai CN 1)
  const dayBefore = `${curY}-${pad(curM)}-05`;
  const dayBefore2 = `${curY}-${pad(curM)}-09`;
  const dayBefore3 = `${curY}-${pad(curM)}-12`;
  [dayBefore, dayBefore2, dayBefore3].forEach((d, idx) => {
    lh.push({ maLH: lhId, maPT: 101, maHV: idx + 1, maCN: 2, ngay: d, gioBatDau: "09:00", gioKetThuc: "10:00", trangThai: "DaHoanThanh" });
    danhGia.push({ maLH: lhId, maHV: idx + 1, maPT: 101, soSao: idx === 1 ? 4 : 5, nhanXet: "HLV hướng dẫn rất tận tâm", ngayDanhGia: `${d} 11:00:00` });
    lhId++;
  });
  // Cac PT khac trong thang hien tai va sap toi
  for (let i = 0; i < 60; i++) {
    const ptRec = nv.filter((x) => x.chucVu === "PT")[i % 24];
    const past = i < 40;
    const d = past ? addDays(today, -(1 + (i % 22))) : addDays(today, 1 + (i % 10));
    const ct = getCnAt(dummyStore, ptRec.maNV, d);
    const cnId = ct?.maCN ?? ptRec.maCN;
    const h0 = 7 + ((i * 3) % 13);
    const st = past ? (i % 8 === 0 ? "DaHuy" : "DaHoanThanh") : "DaDat";
    lh.push({ maLH: lhId, maPT: ptRec.maNV, maHV: (i % 48) + 1, maCN: cnId, ngay: d, gioBatDau: `${pad(h0)}:00`, gioKetThuc: `${pad(h0 + 1)}:00`, trangThai: st });
    if (st === "DaHoanThanh" && i % 2 === 0) {
      danhGia.push({ maLH: lhId, maHV: (i % 48) + 1, maPT: ptRec.maNV, soSao: 4 + (i % 2), nhanXet: "Buổi tập hiệu quả", ngayDanhGia: `${d} ${pad(h0 + 2)}:00:00` });
    }
    lhId++;
  }

  // Check-in hom nay theo khung gio (don vao khung cao diem 17h-20h!) + cac ngay truoc
  const checkIn: CheckInRec[] = [];
  let ciId = 1;
  // Hom nay: ~95 luot tap trung 17h-20h cho cac chi nhanh, rieng CN 1 co nhieu de demo dep
  const peakHours = [6, 7, 8, 9, 10, 12, 14, 16, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 20, 21];
  for (let i = 0; i < 110; i++) {
    const cnId = i < 42 ? 1 : ((i % 12) + 1);
    const h = peakHours[i % peakHours.length];
    const mm = pad((i * 7) % 60);
    const outH = Math.min(22, h + 1);
    const open = h >= 17 && i % 4 === 0;
    const hvId = (i % 65) + 1;
    checkIn.push({
      maCheckIn: ciId++, maHV: hvId, maTB: (cnId - 1) * 2 + 1 + (i % 2), maCN: cnId,
      thoiGianVao: `${today} ${pad(h)}:${mm}:00`, thoiGianRa: open ? null : `${today} ${pad(outH)}:${mm}:00`,
    });
  }
  // Check-in lich su (bo qua HV 66..96 de co du lieu "lau ngay chua quay lai"!)
  for (let i = 0; i < 65; i++) {
    const d = addDays(today, -(2 + rnd(20)));
    const cnId = (i % 12) + 1;
    checkIn.push({
      maCheckIn: ciId++, maHV: i + 1, maTB: (cnId - 1) * 2 + 1, maCN: cnId,
      thoiGianVao: `${d} 18:15:00`, thoiGianRa: `${d} 19:30:00`,
    });
  }
  // Vai hoi vien co lan check-in cu > 35 ngay
  for (let i = 65; i < 82; i++) {
    const d = addDays(today, -(35 + rnd(70)));
    const cnId = (i % 12) + 1;
    checkIn.push({
      maCheckIn: ciId++, maHV: i + 1, maTB: (cnId - 1) * 2 + 1, maCN: cnId,
      thoiGianVao: `${d} 17:45:00`, thoiGianRa: `${d} 19:00:00`,
    });
  }

  const store: Store = {
    cn, dv, cnDv, hang, goi, sp, tonKho, tb, hv, hvGoi, nv, lsct, lsl, hhpt, blt: [], cthh: [],
    lh, danhGia, hd, cthd, cthdSp, lsDiem, checkIn, dtNgay, doiSoat: [],
    seq: { lh: lhId, goi: goi.length + 1, hvGoi: hvGoiId, hd: hdId, lsDiem: lsId, ci: ciId, ds: 1, tk: 1, nk: 1 },
    tk: null, nk: [],
  };
  computePayrollInPlace(store, curM, curY);
  return store;
}

const db = (): Store => (g.__fitlifeDemo ??= seed());
const isPT = (m: Store, maPT: number) => m.nv.find((p) => p.maNV === maPT && p.chucVu.startsWith("PT"));
const startMs = (l: LH) => new Date(`${l.ngay}T${l.gioBatDau}:00`).getTime();
const busy = (l: LH) => l.trangThai === "DaDat" || l.trangThai === "DaHoanThanh";
const cnName = (m: Store, maCN: number) => m.cn.find((c) => c.maCN === maCN)?.tenCN ?? `CN #${maCN}`;

function toRow(m: Store, l: LH): LichHen {
  const dg = m.danhGia.find((x) => x.maLH === l.maLH);
  return {
    maLH: l.maLH, maPT: l.maPT, tenPT: m.nv.find((p) => p.maNV === l.maPT)?.hoTen ?? "",
    maHV: l.maHV, tenHV: m.hv.find((h) => h.maHV === l.maHV)?.hoTen ?? "",
    maCN: l.maCN, tenCN: cnName(m, l.maCN),
    ngay: l.ngay, gioBatDau: l.gioBatDau, gioKetThuc: l.gioKetThuc,
    trangThai: l.trangThai,
    coTheHuy: l.trangThai === "DaDat" && startMs(l) > Date.now(),
    coTheHoanThanh: l.trangThai === "DaDat",
    daDanhGia: Boolean(dg),
    soSao: dg?.soSao ?? null,
  };
}

function toSlot(m: Store, l: LH): KhungGio {
  const r = toRow(m, l);
  return { maLH: r.maLH, maPT: r.maPT, maHV: r.maHV, tenHV: r.tenHV, tenPT: r.tenPT, gioBatDau: r.gioBatDau, gioKetThuc: r.gioKetThuc, trangThai: r.trangThai };
}

function toCheckInRow(m: Store, c: CheckInRec): CheckInRow {
  return {
    maCheckIn: c.maCheckIn,
    maHV: c.maHV,
    tenHV: m.hv.find((h) => h.maHV === c.maHV)?.hoTen ?? `HV #${c.maHV}`,
    maCN: c.maCN,
    tenCN: cnName(m, c.maCN),
    maTB: c.maTB,
    tenTB: m.tb.find((t) => t.maTB === c.maTB)?.tenTB ?? `TB #${c.maTB}`,
    thoiGianVao: c.thoiGianVao,
    thoiGianRa: c.thoiGianRa,
  };
}

async function accounts(): Promise<TaiKhoanDangNhap[]> {
  const m = db();
  if (!m.tk) {
    const h = await hashPassword(DEMO_PASSWORD);
    const mk = (tenDangNhap: string, vaiTro: TaiKhoanDangNhap["vaiTro"], hoTen: string, maNV: number | null, maHV: number | null): TaiKhoanDangNhap => {
      const nv = maNV ? m.nv.find((x) => x.maNV === maNV) : null;
      return {
        maTK: m.seq.tk++, tenDangNhap, vaiTro, hoTen, maNV, maHV,
        maCN: nv?.maCN ?? null, tenCN: nv ? cnName(m, nv.maCN) : null,
        trangThai: "HoatDong", dangNhapCuoi: null, ngayTao: todayLocal(), matKhauHash: h, soLanSai: 0, dangKhoa: false,
      };
    };
    m.tk = [
      mk("bangiamdoc", "BanGiamDoc", "Nguyễn Minh Giám Đốc", null, null),
      mk("qlcn1", "QuanLyCN", m.nv.find((x) => x.maNV === 1)!.hoTen, 1, null),
      mk("letan1", "LeTan", m.nv.find((x) => x.maNV === 21)!.hoTen, 21, null),
      mk("banhang1", "BanHang", m.nv.find((x) => x.maNV === 51)!.hoTen, 51, null),
      mk("pt101", "PT", m.nv.find((x) => x.maNV === 101)!.hoTen, 101, null),
      mk("pt102", "PT", m.nv.find((x) => x.maNV === 102)!.hoTen, 102, null),
      mk("hv1", "HoiVien", m.hv[0].hoTen, null, 1),
      mk("hv2", "HoiVien", m.hv[1].hoTen, null, 2),
    ];
  }
  return m.tk;
}

const lockUntil = new Map<number, number>();
const ptLocks = new Map<string, Promise<unknown>>();
const pub = (account: TaiKhoanDangNhap): Omit<TaiKhoanDangNhap, "matKhauHash" | "soLanSai" | "dangKhoa"> => {
  const { matKhauHash, soLanSai, dangKhoa, ...rest } = account;
  void matKhauHash;
  void soLanSai;
  void dangKhoa;
  return rest;
};

export const demoRepo: Repo = {
  mode: "demo",
  async chiNhanh() { return db().cn; },
  async taoChiNhanh(i) {
    const m = db();
    const maCN = Math.max(0, ...m.cn.map((c) => c.maCN)) + 1;
    m.cn.push({ maCN, ...i });
    return { maCN };
  },
  async suaChiNhanh(maCN, i) {
    const m = db();
    const branch = m.cn.find((c) => c.maCN === maCN);
    if (!branch) throw new AppError("Không tìm thấy chi nhánh.", "notfound");
    Object.assign(branch, i);
  },
  async xoaChiNhanh(maCN) {
    const m = db();
    if (!m.cn.some((c) => c.maCN === maCN)) throw new AppError("Không tìm thấy chi nhánh.", "notfound");
    if (m.nv.some((n) => n.maCN === maCN) || m.hd.some((h) => h.maCN === maCN)) {
      throw new AppError("Không thể xóa chi nhánh đang có nhân viên hoặc dữ liệu liên kết.", "rule");
    }
    m.cn = m.cn.filter((c) => c.maCN !== maCN);
  },
  async dichVuChiNhanh(maCN): Promise<DichVuChiNhanh[]> {
    const m = db();
    return m.dv.map((d) => ({ ...d, coTaiChiNhanh: m.cnDv.has(`${maCN}:${d.maDV}`) }));
  },
  async datDichVuChiNhanh(maCN, maDV, bat) {
    const m = db();
    if (!m.cn.some((c) => c.maCN === maCN) || !m.dv.some((d) => d.maDV === maDV)) throw new AppError("Chi nhánh hoặc dịch vụ không tồn tại.", "notfound");
    if (bat) m.cnDv.add(`${maCN}:${maDV}`); else m.cnDv.delete(`${maCN}:${maDV}`);
  },
  async timHoiVien(q) {
    const m = db();
    const k = ci(q);
    return m.hv.filter((h) => String(h.maHV) === q || ci(h.hoTen).includes(k) || h.sdt.includes(q) || h.cccd.includes(q)).slice(0, 15)
      .map((h) => ({
        maHV: h.maHV, hoTen: h.hoTen, sdt: h.sdt, email: h.email, cccd: h.cccd,
        tenHang: m.hang.find((x) => x.maHang === h.maHang)?.tenHang ?? null,
        tongChiTieuNam: h.tongChiTieuNam, diemLoyalty: h.diemLoyalty,
      }));
  },
  async dsHoiVien(q) {
    const m = db();
    const k = ci(q ?? "");
    return m.hv.filter((h) => !k || ci(h.hoTen).includes(k) || h.sdt.includes(q ?? "") || h.email.includes(q ?? "") || h.cccd.includes(q ?? "") || String(h.maHV) === q)
      .slice(0, 200).map((h) => ({
        maHV: h.maHV, hoTen: h.hoTen, sdt: h.sdt, email: h.email, cccd: h.cccd,
        tenHang: m.hang.find((x) => x.maHang === h.maHang)?.tenHang ?? null,
        tongChiTieuNam: h.tongChiTieuNam, diemLoyalty: h.diemLoyalty,
      }));
  },
  async taoHoiVien(i) {
    const m = db();
    const maHV = Math.max(0, ...m.hv.map((h) => h.maHV)) + 1;
    m.hv.push({ maHV, hoTen: i.hoTen, sdt: i.sdt ?? "", email: i.email ?? "", cccd: i.cccd ?? "", gioiTinh: i.gioiTinh ?? "", ngaySinh: i.ngaySinh ?? "", ngayDangKy: todayLocal(), tongChiTieuNam: 0, maHang: null as unknown as number, diemLoyalty: 0 });
    return { maHV };
  },
  async suaHoiVien(maHV, i) {
    const h = db().hv.find((x) => x.maHV === maHV);
    if (!h) throw new AppError("Không tìm thấy hội viên.", "notfound");
    Object.assign(h, i);
  },
  async xoaHoiVien(maHV) {
    const m = db();
    if (m.hd.some((h) => h.maHV === maHV) || m.checkIn.some((c) => c.maHV === maHV) || m.hvGoi.some((g) => g.maHV === maHV)) {
      throw new AppError("Không thể xóa hội viên đã có dữ liệu liên kết.", "rule");
    }
    m.hv = m.hv.filter((h) => h.maHV !== maHV);
  },
  async hoSoHoiVien(maHV): Promise<HoiVienProfile | null> {
    const m = db();
    const h = m.hv.find((x) => x.maHV === maHV);
    if (!h) return null;
    const sorted = [...m.hang].sort((a, b) => a.nguongChiTieuToiThieu - b.nguongChiTieuToiThieu);
    const curHang = sorted.find((x) => x.maHang === h.maHang) ?? sorted[0];
    const nextHang = sorted.find((x) => x.nguongChiTieuToiThieu > h.tongChiTieuNam) ?? null;
    return {
      maHV: h.maHV, hoTen: h.hoTen, sdt: h.sdt, email: h.email, cccd: h.cccd,
      gioiTinh: h.gioiTinh, ngaySinh: h.ngaySinh, ngayDangKy: h.ngayDangKy,
      maHang: curHang?.maHang ?? null, tenHang: curHang?.tenHang ?? null,
      nguongHienTai: curHang?.nguongChiTieuToiThieu ?? 0,
      hangTiepTheo: nextHang?.tenHang ?? null, nguongTiepTheo: nextHang?.nguongChiTieuToiThieu ?? null,
      tongChiTieuNam: h.tongChiTieuNam, diemLoyalty: h.diemLoyalty,
      lichSuDiem: m.lsDiem.filter((x) => x.maHV === maHV).sort((a, b) => b.thoiDiem.localeCompare(a.thoiDiem)).slice(0, 20)
        .map((x) => ({ maLS: x.maLS, thoiDiem: x.thoiDiem, diemCong: x.diemCong, maHD: x.maHD })),
      checkInGanDay: m.checkIn.filter((c) => c.maHV === maHV).sort((a, b) => b.thoiGianVao.localeCompare(a.thoiGianVao)).slice(0, 10)
        .map((c) => toCheckInRow(m, c)),
    };
  },
  async goiPTHoiVien(maHV, ngay) {
    const m = db();
    return m.hvGoi.filter((x) => x.maHV === maHV && x.trangThai === "ConHieuLuc" && x.ngayBatDau <= ngay && x.ngayHetHan >= ngay && x.soBuoiPTConLai > 0)
      .map((x) => ({ maHVGoi: x.maHVGoi, maGoi: x.maGoi, tenGoi: m.goi.find((y) => y.maGoi === x.maGoi)!.tenGoi, ngayBatDau: x.ngayBatDau, ngayHetHan: x.ngayHetHan, soBuoiPTConLai: x.soBuoiPTConLai }));
  },
  async timPT({ maCN, ngay, q }): Promise<PT[]> {
    const m = db();
    const k = q ? ci(q) : "";
    const d = ngay ?? todayLocal();
    return m.nv.filter((p) => {
      if (!p.chucVu.startsWith("PT") || p.trangThai !== "Dang lam") return false;
      if (maCN) {
        const ct = getCnAt(m, p.maNV, d);
        if (!ct || ct.maCN !== maCN) return false;
      }
      if (k && !ci(p.hoTen).includes(k) && String(p.maNV) !== q) return false;
      return true;
    }).slice(0, 40).map((p) => ({ maPT: p.maNV, hoTen: p.hoTen, sdt: p.sdt, maCN: p.maCN, tenCN: cnName(m, p.maCN) }));
  },
  async lichTrongNgay(maPT, maHV, ngay) {
    const m = db();
    return {
      pt: m.lh.filter((l) => l.maPT === maPT && l.ngay === ngay && busy(l)).sort((a, b) => a.gioBatDau.localeCompare(b.gioBatDau)).map((l) => toSlot(m, l)),
      hoiVien: maHV ? m.lh.filter((l) => l.maHV === maHV && l.ngay === ngay && busy(l)).sort((a, b) => a.gioBatDau.localeCompare(b.gioBatDau)).map((l) => toSlot(m, l)) : [],
    };
  },
  async datLich(i) {
    // Mo phong sp_getapplock theo (MaPT, Ngay) de xu ly 2 request dong thoi tuan tu & khong deadlock
    const resKey = `PT_${i.maPT}_${i.ngay}`;
    const prev = ptLocks.get(resKey) ?? Promise.resolve();
    const task = prev.catch(() => {}).then(async () => {
      const m = db();
      if (toMinutes(i.gioKetThuc) <= toMinutes(i.gioBatDau)) throw fromSql({ number: 51010 });
      if (!m.hv.some((h) => h.maHV === i.maHV)) throw fromSql({ number: 51012 });
      const p = isPT(m, i.maPT);
      if (!p || p.trangThai !== "Dang lam") throw fromSql({ number: 51013 });
      const ct = getCnAt(m, i.maPT, i.ngay);
      if (!ct || ct.maCN !== i.maCN) throw fromSql({ number: 51014 });
      const ptPackage = m.hvGoi.find((x) => x.maHV === i.maHV && x.trangThai === "ConHieuLuc" && x.ngayBatDau <= i.ngay && x.ngayHetHan >= i.ngay && x.soBuoiPTConLai > 0);
      if (!ptPackage)
        throw fromSql({ number: 51015 });
      if (m.lh.some((l) => l.maPT === i.maPT && l.ngay === i.ngay && busy(l) && overlaps(i.gioBatDau, i.gioKetThuc, l.gioBatDau, l.gioKetThuc)))
        throw fromSql({ number: 51016 });
      const maLH = m.seq.lh++;
      m.lh.push({ maLH, maPT: i.maPT, maHV: i.maHV, maCN: i.maCN, ngay: i.ngay, gioBatDau: i.gioBatDau, gioKetThuc: i.gioKetThuc, trangThai: "DaDat" });
      ptPackage.soBuoiPTConLai -= 1;
      return { maLH };
    });
    ptLocks.set(resKey, task);
    return task;
  },
  async lichSu(f: LichSuFilter) {
    const m = db();
    const all = m.lh.filter((l) =>
      (!f.maHV || l.maHV === f.maHV) && (!f.maPT || l.maPT === f.maPT) && (!f.maCN || l.maCN === f.maCN) &&
      (!f.trangThai || l.trangThai === f.trangThai) && (!f.tu || l.ngay >= f.tu) && (!f.den || l.ngay <= f.den))
      .sort((a, b) => (b.ngay + b.gioBatDau).localeCompare(a.ngay + a.gioBatDau) || b.maLH - a.maLH);
    const c = (t: string) => all.filter((l) => l.trangThai === t).length;
    return {
      rows: all.slice((f.page - 1) * f.pageSize, f.page * f.pageSize).map((l) => toRow(m, l)),
      total: all.length, page: f.page, pageSize: f.pageSize,
      tong: { daDat: c("DaDat"), daHoanThanh: c("DaHoanThanh"), daHuy: c("DaHuy") },
    };
  },
  async huyLich(maLH, maHV, maCN) {
    const l = db().lh.find((x) => x.maLH === maLH && (!maHV || x.maHV === maHV) && (!maCN || x.maCN === maCN));
    if (!l) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
    if (l.trangThai !== "DaDat") throw new AppError("Chỉ có thể hủy lịch ở trạng thái “Đã đặt”.", "rule");
    if (startMs(l) <= Date.now()) throw new AppError("Lịch hẹn đã đến giờ hoặc đã qua, không thể hủy.", "rule");
    l.trangThai = "DaHuy";
  },
  async hoanThanhLich(maLH, actor) {
    const l = db().lh.find((x) => x.maLH === maLH && (!actor.maPT || x.maPT === actor.maPT) && (!actor.maCN || x.maCN === actor.maCN));
    if (!l) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
    if (l.trangThai !== "DaDat") throw new AppError("Chỉ có thể hoàn thành lịch ở trạng thái “Đã đặt”.", "rule");
    l.trangThai = "DaHoanThanh";
  },
  async danhGiaLich(maLH, maHV, soSao, nhanXet) {
    const m = db();
    const l = m.lh.find((x) => x.maLH === maLH && x.maHV === maHV);
    if (!l) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
    if (l.trangThai !== "DaHoanThanh") throw new AppError("Chỉ có thể đánh giá buổi tập đã hoàn thành.", "rule");
    const ex = m.danhGia.find((x) => x.maLH === maLH);
    if (ex) { ex.soSao = soSao; ex.nhanXet = nhanXet ?? null; ex.ngayDanhGia = nowStr(); }
    else m.danhGia.push({ maLH, maHV, maPT: l.maPT, soSao, nhanXet: nhanXet ?? null, ngayDanhGia: nowStr() });
  },

  // --- Vấn đề 1 & 3: Check-in / Check-out ---
  async thietBiChiNhanh(maCN): Promise<ThietBi[]> {
    const m = db();
    return m.tb.filter((t) => t.maCN === maCN).map((t) => ({ ...t, tenCN: cnName(m, t.maCN) }));
  },
  async checkIn(maHV, maTB) {
    const t0 = performance.now();
    const m = db();
    const tb = m.tb.find((x) => x.maTB === maTB);
    if (!tb) throw fromSql({ number: 51001 });
    const h = m.hv.find((x) => x.maHV === maHV);
    if (!h) throw fromSql({ number: 51002 });
    const today = todayLocal();
    const validPkg = m.hvGoi.find((g) => g.maHV === maHV && g.trangThai === "ConHieuLuc" && g.ngayBatDau <= today && g.ngayHetHan >= today);
    if (!validPkg) throw fromSql({ number: 51003 });
    if (m.checkIn.some((c) => c.maHV === maHV && !c.thoiGianRa)) throw fromSql({ number: 51004 });
    const maCheckIn = m.seq.ci++;
    const thoiGianVao = nowStr();
    m.checkIn.unshift({ maCheckIn, maHV, maTB, maCN: tb.maCN, thoiGianVao, thoiGianRa: null });
    return {
      maCheckIn, maCN: tb.maCN, tenCN: cnName(m, tb.maCN), maHV, tenHV: h.hoTen,
      thoiGianVao, elapsedMs: Number((performance.now() - t0).toFixed(2)),
      goiHopLe: m.goi.find((g) => g.maGoi === validPkg.maGoi)?.tenGoi ?? null,
    };
  },
  async checkOut(maHV) {
    const m = db();
    const open = m.checkIn.find((c) => c.maHV === maHV && !c.thoiGianRa);
    if (!open) throw fromSql({ number: 51005 });
    open.thoiGianRa = nowStr();
    return { maCheckIn: open.maCheckIn, thoiGianRa: open.thoiGianRa };
  },
  async baoCaoCheckIn(maCN, ngay, gio) {
    const t0 = performance.now();
    const m = db();
    const list = m.checkIn.filter((c) => c.maCN === maCN && c.thoiGianVao.slice(0, 10) === ngay);
    const byHour = new Map<number, { soLuot: number; hvs: Set<number> }>();
    for (let h = 5; h <= 22; h++) byHour.set(h, { soLuot: 0, hvs: new Set() });
    for (const c of list) {
      const h = Number(c.thoiGianVao.slice(11, 13));
      const b = byHour.get(h) ?? { soLuot: 0, hvs: new Set() };
      b.soLuot += 1;
      b.hvs.add(c.maHV);
      byHour.set(h, b);
    }
    const filtered = gio !== undefined ? list.filter((c) => Number(c.thoiGianVao.slice(11, 13)) === gio) : list;
    return {
      ngay, maCN,
      tongLuot: list.length,
      dangTrongPhong: list.filter((c) => !c.thoiGianRa).length,
      elapsedMs: Number((performance.now() - t0).toFixed(2)),
      theoGio: Array.from(byHour.entries()).sort((a, b) => a[0] - b[0]).map(([g, v]) => ({ gio: g, soLuot: v.soLuot, soHoiVien: v.hvs.size })),
      rows: filtered.sort((a, b) => b.thoiGianVao.localeCompare(a.thoiGianVao)).slice(0, 100).map((c) => toCheckInRow(m, c)),
    };
  },

  // --- Cấp Chi nhánh: Doanh thu, bán chạy, tồn kho, hiệu suất PT, chưa quay lại ---
  async doanhThuChiNhanh({ maCN, ky, ngay, doiSoat }) {
    const t0 = performance.now();
    const m = db();
    const { tu, den } = periodRange(ky, ngay);
    const rows = Array.from(m.dtNgay.values()).filter((r) => r.maCN === maCN && r.ngay >= tu && r.ngay <= den);
    const tongDoanhThu = rows.reduce((s, r) => s + r.doanhThu, 0);
    const tongHoaDon = rows.reduce((s, r) => s + r.soHoaDon, 0);
    const buckets = new Map<string, { soHoaDon: number; doanhThu: number }>();
    for (const r of rows) {
      const label = ky === "nam" ? `T${Number(r.ngay.slice(5, 7))}` : ky === "quy" ? `T${Number(r.ngay.slice(5, 7))}` : `${r.ngay.slice(8, 10)}/${r.ngay.slice(5, 7)}`;
      const b = buckets.get(label) ?? { soHoaDon: 0, doanhThu: 0 };
      b.soHoaDon += r.soHoaDon; b.doanhThu += r.doanhThu;
      buckets.set(label, b);
    }
    const elapsedMs = Number((performance.now() - t0).toFixed(2));
    let ds = null;
    if (doiSoat) {
      const t1 = performance.now();
      const raw = m.hd.filter((h) => h.maCN === maCN && h.ngayLap.slice(0, 10) >= tu && h.ngayLap.slice(0, 10) <= den);
      const rawSum = raw.reduce((s, h) => s + h.tongTien, 0);
      ds = { tongHoaDon: raw.length, tongDoanhThu: rawSum, elapsedMs: Number((performance.now() - t1).toFixed(2)), khop: raw.length === tongHoaDon && rawSum === tongDoanhThu };
    }
    return {
      ky, maCN, tu, den, tongDoanhThu, tongHoaDon, nguon: "TH_DOANH_THU_NGAY", elapsedMs, doiSoatHoaDon: ds,
      series: Array.from(buckets.entries()).map(([nhan, v]) => ({ nhan, ...v })),
    };
  },
  async banChayChiNhanh({ maCN, tu, den }) {
    const m = db();
    const hdIds = new Set(m.hd.filter((h) => h.maCN === maCN && h.ngayLap.slice(0, 10) >= tu && h.ngayLap.slice(0, 10) <= den).map((h) => h.maHD));
    const gMap = new Map<number, { soLuong: number; doanhThu: number }>();
    for (const c of m.cthd) {
      if (!hdIds.has(c.maHD)) continue;
      const b = gMap.get(c.maGoi) ?? { soLuong: 0, doanhThu: 0 };
      b.soLuong += c.soLuong; b.doanhThu += c.tongTien;
      gMap.set(c.maGoi, b);
    }
    const sMap = new Map<number, { soLuong: number; doanhThu: number }>();
    for (const c of m.cthdSp) {
      if (!hdIds.has(c.maHD)) continue;
      const b = sMap.get(c.maSP) ?? { soLuong: 0, doanhThu: 0 };
      b.soLuong += c.soLuong; b.doanhThu += c.tongTien;
      sMap.set(c.maSP, b);
    }
    return {
      maCN, tu, den, hoTroSanPhamHoaDon: true,
      goi: Array.from(gMap.entries()).map(([ma, v]) => {
        const g = m.goi.find((x) => x.maGoi === ma)!;
        return { ma, ten: g.tenGoi, loai: g.loaiGoi, ...v };
      }).sort((a, b) => b.doanhThu - a.doanhThu),
      sanPham: Array.from(sMap.entries()).map(([ma, v]) => {
        const p = m.sp.find((x) => x.maSP === ma)!;
        return { ma, ten: p.tenSP, loai: p.loai, ...v };
      }).sort((a, b) => b.doanhThu - a.doanhThu),
    };
  },
  async tonKhoChiNhanh({ maCN, loai, sapHet, q }) {
    const m = db();
    const k = q ? ci(q) : "";
    return m.tonKho.filter((t) => t.maCN === maCN).map((t) => {
      const p = m.sp.find((x) => x.maSP === t.maSP)!;
      return {
        maSP: p.maSP, tenSP: p.tenSP, loai: p.loai, giaBan: p.giaBan,
        mucTonToiThieu: p.mucTonToiThieu, maCN: t.maCN, soLuongTon: t.soLuongTon,
        sapHet: t.soLuongTon <= p.mucTonToiThieu,
      };
    }).filter((r) => (!loai || r.loai === loai) && (!sapHet || r.sapHet) && (!k || ci(r.tenSP).includes(k)))
      .sort((a, b) => Number(b.sapHet) - Number(a.sapHet) || a.soLuongTon - b.soLuongTon);
  },
  async dsSanPham(q) {
    const m = db();
    const k = ci(q ?? "");
    return m.sp.filter((p) => !k || ci(p.tenSP).includes(k) || ci(p.loai).includes(k)).map((p) => ({
      maSP: p.maSP, tenSP: p.tenSP, loai: p.loai, giaBan: p.giaBan, mucTonToiThieu: p.mucTonToiThieu,
      maCN: 0, soLuongTon: 0, sapHet: false,
    }));
  },
  async taoSanPham(i) {
    const m = db();
    const maSP = Math.max(0, ...m.sp.map((p) => p.maSP)) + 1;
    m.sp.push({ maSP, tenSP: i.tenSP, loai: i.loai ?? "", giaBan: i.giaBan, mucTonToiThieu: i.mucTonToiThieu });
    for (const branch of m.cn) m.tonKho.push({ maSP, maCN: branch.maCN, soLuongTon: 0 });
    return { maSP };
  },
  async suaSanPham(maSP, i) {
    const p = db().sp.find((x) => x.maSP === maSP);
    if (!p) throw new AppError("Không tìm thấy sản phẩm.", "notfound");
    Object.assign(p, i);
  },
  async xoaSanPham(maSP) {
    const m = db();
    if (m.cthdSp.some((c) => c.maSP === maSP) || m.tonKho.some((t) => t.maSP === maSP && t.soLuongTon > 0)) {
      throw new AppError("Không thể xóa sản phẩm đang có tồn kho hoặc hóa đơn.", "rule");
    }
    m.sp = m.sp.filter((p) => p.maSP !== maSP);
    m.tonKho = m.tonKho.filter((t) => t.maSP !== maSP);
  },
  async dieuChinhTonKho(maSP, maCN, soLuongThayDoi) {
    const m = db();
    const p = m.sp.find((x) => x.maSP === maSP);
    if (!p) throw fromSql({ number: 51060 });
    if (!m.cn.some((c) => c.maCN === maCN)) throw fromSql({ number: 51061 });
    let tk = m.tonKho.find((t) => t.maSP === maSP && t.maCN === maCN);
    if (!tk) {
      if (soLuongThayDoi < 0) throw fromSql({ number: 51062 });
      tk = { maSP, maCN, soLuongTon: 0 };
      m.tonKho.push(tk);
    }
    if (tk.soLuongTon + soLuongThayDoi < 0) throw fromSql({ number: 51062 });
    tk.soLuongTon += soLuongThayDoi;
    return { maSP, tenSP: p.tenSP, loai: p.loai, giaBan: p.giaBan, mucTonToiThieu: p.mucTonToiThieu, maCN, soLuongTon: tk.soLuongTon, sapHet: tk.soLuongTon <= p.mucTonToiThieu };
  },
  async hieuSuatPTChiNhanh({ maCN, thang, nam }) {
    const m = db();
    const pad = (x: number) => String(x).padStart(2, "0");
    const dau = `${nam}-${pad(thang)}-01`;
    const last = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
    const cuoi = `${nam}-${pad(thang)}-${pad(last)}`;
    // Lay tat ca PT tung cong tac tai CN nay trong thang
    const ptIds = new Set(
      m.lsct.filter((ct) => ct.maCN === maCN && ct.chucVu.startsWith("PT") && ct.ngayBatDau <= cuoi && (!ct.ngayKetThuc || ct.ngayKetThuc >= dau)).map((ct) => ct.maNV),
    );
    return Array.from(ptIds).map((maPT) => {
      const nv = m.nv.find((x) => x.maNV === maPT)!;
      const buoi = m.lh.filter((l) => l.maPT === maPT && l.ngay >= dau && l.ngay <= cuoi && getCnAt(m, maPT, l.ngay)?.maCN === maCN);
      const hoanThanh = buoi.filter((l) => l.trangThai === "DaHoanThanh").length;
      const hh = m.cthh.filter((c) => c.maNV === maPT && c.thang === thang && c.nam === nam && c.maCN === maCN).reduce((s, c) => s + c.thanhTien, 0);
      const dg = m.danhGia.filter((d) => d.maPT === maPT);
      const tb = dg.length ? Number((dg.reduce((s, d) => s + d.soSao, 0) / dg.length).toFixed(1)) : null;
      return {
        maPT, hoTen: nv.hoTen, sdt: nv.sdt,
        soBuoiHoanThanh: hoanThanh,
        soBuoiDaDat: buoi.filter((l) => l.trangThai === "DaDat").length,
        soBuoiHuy: buoi.filter((l) => l.trangThai === "DaHuy").length,
        tongHoaHong: hh,
        diemDanhGia: tb,
        soLuotDanhGia: dg.length,
      };
    }).sort((a, b) => b.soBuoiHoanThanh - a.soBuoiHoanThanh);
  },
  async sapHetHan({ ngay, soNgay, maCN }) {
    const t0 = performance.now();
    const m = db();
    const end = addDays(ngay, soNgay);
    const hvInCn = maCN ? new Set(m.hd.filter((h) => h.maCN === maCN).map((h) => h.maHV)) : null;
    const rows: SapHetHanRow[] = m.hvGoi.filter((x) =>
      x.trangThai === "ConHieuLuc" && x.ngayHetHan >= ngay && x.ngayHetHan <= end && (!hvInCn || hvInCn.has(x.maHV)),
    ).map((x) => {
      const h = m.hv.find((y) => y.maHV === x.maHV)!;
      const gd = m.goi.find((y) => y.maGoi === x.maGoi)!;
      return {
        maHVGoi: x.maHVGoi, maHV: h.maHV, hoTen: h.hoTen, sdt: h.sdt, email: h.email,
        tenHang: m.hang.find((z) => z.maHang === h.maHang)?.tenHang ?? null,
        maGoi: gd.maGoi, tenGoi: gd.tenGoi, loaiGoi: gd.loaiGoi,
        ngayBatDau: x.ngayBatDau, ngayHetHan: x.ngayHetHan,
        conLaiNgay: Math.round((Date.parse(x.ngayHetHan) - Date.parse(ngay)) / 86400000),
        soBuoiPTConLai: x.soBuoiPTConLai,
        daGiaHan: m.hvGoi.some((y) => y.maHV === x.maHV && y.trangThai === "ConHieuLuc" && y.maHVGoi !== x.maHVGoi && y.ngayHetHan > x.ngayHetHan),
      };
    }).sort((a, b) => a.ngayHetHan.localeCompare(b.ngayHetHan) || a.hoTen.localeCompare(b.hoTen));
    return { ngayThamChieu: ngay, soNgay, elapsedMs: Number((performance.now() - t0).toFixed(2)), rows };
  },
  async lauNgayChuaQuayLai({ ngay, soNgay, maCN }) {
    const m = db();
    const cutoff = addDays(ngay, -soNgay);
    const hvInCn = maCN ? new Set(m.hd.filter((h) => h.maCN === maCN).map((h) => h.maHV)) : null;
    return m.hv.filter((h) => !hvInCn || hvInCn.has(h.maHV)).map((h) => {
      const cis = m.checkIn.filter((c) => c.maHV === h.maHV).sort((a, b) => b.thoiGianVao.localeCompare(a.thoiGianVao));
      const last = cis[0];
      const lastDate = last?.thoiGianVao.slice(0, 10) ?? null;
      if (lastDate && lastDate > cutoff) return null;
      return {
        maHV: h.maHV, hoTen: h.hoTen, sdt: h.sdt, email: h.email,
        tenHang: m.hang.find((x) => x.maHang === h.maHang)?.tenHang ?? null,
        lanCheckInCuoi: lastDate,
        soNgayVang: lastDate ? Math.round((Date.parse(ngay) - Date.parse(lastDate)) / 86400000) : null,
        tenCNGanNhat: last ? cnName(m, last.maCN) : null,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => (b.soNgayVang ?? 9999) - (a.soNgayVang ?? 9999));
  },

  // --- Vấn đề 4: Thanh toán, Top 6 tháng, Phân bổ hạng & Đối soát đêm ---
  async thanhToanGoiTap(i) {
    const t0 = performance.now();
    const m = db();
    const gd = m.goi.find((g) => g.maGoi === i.maGoi && g.trangThai === GOI_TRANG_THAI.dangBan);
    if (!gd) throw fromSql({ number: 51050 });
    const h = m.hv.find((x) => x.maHV === i.maHV);
    if (!h) throw fromSql({ number: 51051 });
    if (i.giamGia < 0 || i.giamGia > gd.giaTien) throw fromSql({ number: 51054 });
    const ngay = todayLocal();
    const tong = gd.giaTien - i.giamGia;
    const diem = Math.floor(tong / 100000);
    const maHVGoi = m.seq.hvGoi++;
    m.hvGoi.push({ maHVGoi, maHV: i.maHV, maGoi: i.maGoi, ngayBatDau: ngay, ngayHetHan: addDays(ngay, gd.thoiHanThang * 30), soBuoiPTConLai: gd.soBuoiPT, trangThai: "ConHieuLuc" });
    const maHD = m.seq.hd++;
    m.hd.unshift({ maHD, ngayLap: nowStr(), tongTien: tong, maHV: i.maHV, maNV: i.maNV, maCN: i.maCN, hinhThucThanhToan: i.hinhThucThanhToan, noiDung: gd.tenGoi });
    m.cthd.push({ maHD, maGoi: i.maGoi, maHVGoi, soLuong: 1, donGia: gd.giaTien, giamGia: i.giamGia, tongTien: tong });
    addDtNgay(m, ngay, i.maCN, tong);
    m.lsDiem.unshift({ maLS: m.seq.lsDiem++, thoiDiem: nowStr(), diemCong: diem, maHD, maHV: i.maHV });
    h.tongChiTieuNam += tong;
    h.diemLoyalty += diem;
    const newTier = tierFor(m.hang, h.tongChiTieuNam);
    h.maHang = newTier.maHang;
    return {
      maHD, maHVGoi, tongTien: tong, diemCong: diem, tenHangMoi: newTier.tenHang,
      elapsedMs: Number((performance.now() - t0).toFixed(2)),
      thongBao: "Thanh toán gói tập thành công (cập nhật gia tăng Loyalty + TH_DOANH_THU_NGAY).",
    };
  },
  async banSanPham(i) {
    const t0 = performance.now();
    const m = db();
    const p = m.sp.find((x) => x.maSP === i.maSP);
    if (!p) throw fromSql({ number: 51060 });
    const h = m.hv.find((x) => x.maHV === i.maHV);
    if (!h) throw fromSql({ number: 51051 });
    if (i.soLuong <= 0) throw fromSql({ number: 51063 });
    const tong = p.giaBan * i.soLuong - i.giamGia;
    if (i.giamGia < 0 || tong < 0) throw fromSql({ number: 51054 });
    const tk = m.tonKho.find((t) => t.maSP === i.maSP && t.maCN === i.maCN);
    if (!tk || tk.soLuongTon < i.soLuong) throw fromSql({ number: 51062 });
    tk.soLuongTon -= i.soLuong;
    const ngay = todayLocal();
    const diem = Math.floor(tong / 100000);
    const maHD = m.seq.hd++;
    m.hd.unshift({ maHD, ngayLap: nowStr(), tongTien: tong, maHV: i.maHV, maNV: i.maNV, maCN: i.maCN, hinhThucThanhToan: i.hinhThucThanhToan, noiDung: `${p.tenSP} ×${i.soLuong}` });
    m.cthdSp.push({ maHD, maSP: i.maSP, soLuong: i.soLuong, donGia: p.giaBan, giamGia: i.giamGia, tongTien: tong });
    addDtNgay(m, ngay, i.maCN, tong);
    m.lsDiem.unshift({ maLS: m.seq.lsDiem++, thoiDiem: nowStr(), diemCong: diem, maHD, maHV: i.maHV });
    h.tongChiTieuNam += tong;
    h.diemLoyalty += diem;
    const newTier = tierFor(m.hang, h.tongChiTieuNam);
    h.maHang = newTier.maHang;
    return {
      maHD, tongTien: tong, diemCong: diem, tenHangMoi: newTier.tenHang,
      elapsedMs: Number((performance.now() - t0).toFixed(2)),
      thongBao: "Bán sản phẩm thành công (đã trừ tồn kho, tích điểm & cộng dồn doanh thu).",
    };
  },
  async hoaDonGanDay({ maCN, limit = 25 }): Promise<HoaDonGanDay[]> {
    const m = db();
    return m.hd.filter((h) => !maCN || h.maCN === maCN).sort((a, b) => b.ngayLap.localeCompare(a.ngayLap) || b.maHD - a.maHD).slice(0, limit).map((h) => ({
      maHD: h.maHD, ngayLap: h.ngayLap, maHV: h.maHV,
      tenHV: m.hv.find((x) => x.maHV === h.maHV)?.hoTen ?? `HV #${h.maHV}`,
      maNV: h.maNV, tenNV: m.nv.find((x) => x.maNV === h.maNV)?.hoTen ?? `NV #${h.maNV}`,
      maCN: h.maCN, tenCN: cnName(m, h.maCN), tongTien: h.tongTien,
      hinhThucThanhToan: h.hinhThucThanhToan, noiDung: h.noiDung,
    }));
  },
  async doanhThuCongTy({ ky, ngay }) {
    const t0 = performance.now();
    const m = db();
    const { tu, den } = periodRange(ky, ngay);
    const byCn = new Map<number, { soHoaDon: number; doanhThu: number }>();
    for (const c of m.cn) byCn.set(c.maCN, { soHoaDon: 0, doanhThu: 0 });
    for (const r of m.dtNgay.values()) {
      if (r.ngay < tu || r.ngay > den) continue;
      const b = byCn.get(r.maCN);
      if (b) { b.soHoaDon += r.soHoaDon; b.doanhThu += r.doanhThu; }
    }
    const ciByCn = new Map<number, number>();
    for (const c of m.checkIn) {
      const d = c.thoiGianVao.slice(0, 10);
      if (d >= tu && d <= den) ciByCn.set(c.maCN, (ciByCn.get(c.maCN) ?? 0) + 1);
    }
    const tongDoanhThu = Array.from(byCn.values()).reduce((s, v) => s + v.doanhThu, 0);
    const tongHoaDon = Array.from(byCn.values()).reduce((s, v) => s + v.soHoaDon, 0);
    const tongCheckIn = Array.from(ciByCn.values()).reduce((s, v) => s + v, 0);
    const chiNhanh = m.cn.map((c) => {
      const v = byCn.get(c.maCN)!;
      return {
        maCN: c.maCN, tenCN: c.tenCN, soHoaDon: v.soHoaDon, doanhThu: v.doanhThu,
        tyTrong: tongDoanhThu > 0 ? Number(((v.doanhThu / tongDoanhThu) * 100).toFixed(1)) : 0,
        luotCheckIn: ciByCn.get(c.maCN) ?? 0,
      };
    }).sort((a, b) => b.doanhThu - a.doanhThu);
    return { ky, tu, den, tongDoanhThu, tongHoaDon, tongCheckIn, elapsedMs: Number((performance.now() - t0).toFixed(2)), chiNhanh };
  },
  async topGoi6Thang(ngay) {
    const m = db();
    const tu = addDays(ngay, -180);
    const hdIds = new Set(m.hd.filter((h) => h.ngayLap.slice(0, 10) >= tu && h.ngayLap.slice(0, 10) <= ngay).map((h) => h.maHD));
    const map = new Map<number, { soLuongBan: number; doanhThu: number }>();
    for (const c of m.cthd) {
      if (!hdIds.has(c.maHD)) continue;
      const b = map.get(c.maGoi) ?? { soLuongBan: 0, doanhThu: 0 };
      b.soLuongBan += c.soLuong; b.doanhThu += c.tongTien;
      map.set(c.maGoi, b);
    }
    const total = Array.from(map.values()).reduce((s, v) => s + v.doanhThu, 0);
    return Array.from(map.entries()).map(([maGoi, v]) => {
      const gd = m.goi.find((x) => x.maGoi === maGoi)!;
      return {
        maGoi, tenGoi: gd.tenGoi, loaiGoi: gd.loaiGoi,
        soLuongBan: v.soLuongBan, doanhThu: v.doanhThu,
        tyTrong: total > 0 ? Number(((v.doanhThu / total) * 100).toFixed(1)) : 0,
      };
    }).sort((a, b) => b.doanhThu - a.doanhThu);
  },
  async phanBoHang() {
    const m = db();
    const total = m.hv.length || 1;
    return m.hang.map((h) => {
      const mems = m.hv.filter((x) => x.maHang === h.maHang);
      const avg = mems.length ? mems.reduce((s, x) => s + x.tongChiTieuNam, 0) / mems.length : 0;
      return {
        maHang: h.maHang, tenHang: h.tenHang, nguongChiTieuToiThieu: h.nguongChiTieuToiThieu,
        soHoiVien: mems.length, tyLe: Number(((mems.length / total) * 100).toFixed(1)), chiTieuTB: Math.round(avg),
      };
    });
  },
  async nhatKyDoiSoat(limit = 50): Promise<NhatKyDoiSoatRow[]> {
    const m = db();
    return m.doiSoat.slice(0, limit).map((d) => ({
      maDoiSoat: d.maDoiSoat, thoiDiem: d.thoiDiem, maHV: d.maHV,
      hoTen: m.hv.find((h) => h.maHV === d.maHV)?.hoTen ?? `HV #${d.maHV}`,
      chiTieuCu: d.chiTieuCu, chiTieuMoi: d.chiTieuMoi, diemCu: d.diemCu, diemMoi: d.diemMoi,
      tenHangCu: m.hang.find((x) => x.maHang === d.maHangCu)?.tenHang ?? null,
      tenHangMoi: m.hang.find((x) => x.maHang === d.maHangMoi)?.tenHang ?? null,
      ghiChu: d.ghiChu,
    }));
  },
  async chayDoiSoatDem(ngay) {
    const t0 = performance.now();
    const m = db();
    const moc = ngay ?? todayLocal();
    const tu = addDays(moc, -365);
    let fixed = 0;
    for (const h of m.hv) {
      const tong12 = m.hd.filter((x) => x.maHV === h.maHV && x.ngayLap.slice(0, 10) >= tu && x.ngayLap.slice(0, 10) <= moc).reduce((s, x) => s + x.tongTien, 0);
      const tongDiem = m.lsDiem.filter((x) => x.maHV === h.maHV).reduce((s, x) => s + x.diemCong, 0);
      const newTier = tierFor(m.hang, tong12);
      if (tong12 !== h.tongChiTieuNam || tongDiem !== h.diemLoyalty || newTier.maHang !== h.maHang) {
        m.doiSoat.unshift({
          maDoiSoat: m.seq.ds++, thoiDiem: nowStr(), maHV: h.maHV,
          chiTieuCu: h.tongChiTieuNam, chiTieuMoi: tong12, diemCu: h.diemLoyalty, diemMoi: tongDiem,
          maHangCu: h.maHang, maHangMoi: newTier.maHang, ghiChu: `Đối soát cửa sổ 12 tháng đến ${moc}`,
        });
        h.tongChiTieuNam = tong12; h.diemLoyalty = tongDiem; h.maHang = newTier.maHang;
        fixed++;
      }
    }
    return { ngayDoiSoat: moc, soHoiVienDieuChinh: fixed, elapsedMs: Number((performance.now() - t0).toFixed(2)) };
  },

  // --- Vấn đề 5: Nhân sự toàn hệ thống, Điều chuyển, Lương & Hoa hồng ---
  async dsNhanVien({ maCN, chucVu, trangThai, q, limit = 100 }): Promise<NhanVien[]> {
    const m = db();
    const k = q ? ci(q) : "";
    return m.nv.filter((n) =>
      (!maCN || n.maCN === maCN) && (!chucVu || n.chucVu === chucVu) && (!trangThai || n.trangThai === trangThai) &&
      (!k || ci(n.hoTen).includes(k) || String(n.maNV) === q || n.sdt.includes(q ?? "")),
    ).slice(0, limit).map((n) => ({ ...n, tenCN: cnName(m, n.maCN) }));
  },
  async taoNhanVien(i) {
    const m = db();
    const maNV = Math.max(0, ...m.nv.map((n) => n.maNV)) + 1;
    m.nv.push({ maNV, maCN: i.maCN, hoTen: i.hoTen, sdt: i.sdt ?? "", chucVu: i.chucVu ?? "", ngayVaoLam: i.ngayVaoLam, trangThai: i.trangThai, luongCoBan: i.luongCoBan });
    m.lsct.push({ maNV, ngayBatDau: i.ngayVaoLam, ngayKetThuc: null, maCN: i.maCN, chucVu: i.chucVu ?? "" });
    m.lsl.push({ maNV, ngayHieuLuc: i.ngayVaoLam, ngayHetHieuLuc: null, mucLuong: i.luongCoBan });
    return { maNV };
  },
  async suaNhanVien(maNV, i) {
    const n = db().nv.find((x) => x.maNV === maNV);
    if (!n) throw new AppError("Không tìm thấy nhân viên.", "notfound");
    Object.assign(n, i);
  },
  async xoaNhanVien(maNV) {
    const m = db();
    if (m.hd.some((h) => h.maNV === maNV) || m.lh.some((l) => l.maPT === maNV) || m.cthh.some((c) => c.maNV === maNV) || m.tk?.some((a) => a.maNV === maNV)) {
      throw new AppError("Không thể xóa nhân viên đã có tài khoản hoặc dữ liệu nghiệp vụ.", "rule");
    }
    m.nv = m.nv.filter((n) => n.maNV !== maNV);
    m.lsct = m.lsct.filter((x) => x.maNV !== maNV);
    m.lsl = m.lsl.filter((x) => x.maNV !== maNV);
  },
  async timNhanVien(maNV) {
    const m = db();
    const n = m.nv.find((x) => x.maNV === maNV);
    return n ? { ...n, tenCN: cnName(m, n.maCN) } : null;
  },
  async lichSuCongTac(maNV) {
    const m = db();
    return m.lsct.filter((x) => x.maNV === maNV).sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau))
      .map((x) => ({ ...x, tenCN: cnName(m, x.maCN) }));
  },
  async chiNhanhTaiThoiDiem(maNV, ngay) {
    const m = db();
    const ct = getCnAt(m, maNV, ngay);
    return ct ? { maCN: ct.maCN, tenCN: cnName(m, ct.maCN), chucVu: ct.chucVu } : null;
  },
  async ptTaiChiNhanhNgay(maCN, ngay) {
    const m = db();
    return m.lsct.filter((ct) => ct.maCN === maCN && ct.chucVu.startsWith("PT") && ct.ngayBatDau <= ngay && (!ct.ngayKetThuc || ct.ngayKetThuc >= ngay))
      .map((ct) => ({
        maNV: ct.maNV, hoTen: m.nv.find((x) => x.maNV === ct.maNV)?.hoTen ?? `NV #${ct.maNV}`,
        chucVu: ct.chucVu, ngayBatDau: ct.ngayBatDau, ngayKetThuc: ct.ngayKetThuc,
      }));
  },
  async dieuChuyenNhanVien({ maNV, maCNMoi, ngayChuyen, chucVuMoi }) {
    const m = db();
    const n = m.nv.find((x) => x.maNV === maNV);
    if (!n) throw fromSql({ number: 51020 });
    if (n.trangThai !== "Dang lam") throw fromSql({ number: 51021 });
    if (!m.cn.some((c) => c.maCN === maCNMoi)) throw fromSql({ number: 51022 });
    const open = m.lsct.find((x) => x.maNV === maNV && !x.ngayKetThuc);
    if (!open) throw fromSql({ number: 51023 });
    if (ngayChuyen <= open.ngayBatDau) throw fromSql({ number: 51024 });
    const cvMoi = chucVuMoi || open.chucVu;
    if (open.maCN === maCNMoi && open.chucVu === cvMoi) throw fromSql({ number: 51025 });
    open.ngayKetThuc = addDays(ngayChuyen, -1);
    m.lsct.push({ maNV, ngayBatDau: ngayChuyen, ngayKetThuc: null, maCN: maCNMoi, chucVu: cvMoi });
    n.maCN = maCNMoi; n.chucVu = cvMoi;
    // Dong bo chi nhanh tai khoan neu da tao
    if (m.tk) {
      const a = m.tk.find((x) => x.maNV === maNV);
      if (a) { a.maCN = maCNMoi; a.tenCN = cnName(m, maCNMoi); }
    }
  },
  async lichSuLuong(maNV) {
    return db().lsl.filter((x) => x.maNV === maNV).sort((a, b) => b.ngayHieuLuc.localeCompare(a.ngayHieuLuc));
  },
  async capNhatLuong({ maNV, mucLuongMoi, ngayHieuLuc }) {
    const m = db();
    if (mucLuongMoi <= 0) throw fromSql({ number: 51030 });
    const n = m.nv.find((x) => x.maNV === maNV);
    if (!n) throw fromSql({ number: 51031 });
    const open = m.lsl.find((x) => x.maNV === maNV && !x.ngayHetHieuLuc);
    if (!open) throw fromSql({ number: 51032 });
    if (ngayHieuLuc <= open.ngayHieuLuc) throw fromSql({ number: 51033 });
    open.ngayHetHieuLuc = addDays(ngayHieuLuc, -1);
    m.lsl.push({ maNV, ngayHieuLuc, ngayHetHieuLuc: null, mucLuong: mucLuongMoi });
    n.luongCoBan = mucLuongMoi;
  },
  async tinhLuongThang(thang, nam) {
    const t0 = performance.now();
    const r = computePayrollInPlace(db(), thang, nam);
    return { thang, nam, ...r, elapsedMs: Number((performance.now() - t0).toFixed(2)) };
  },
  async bangLuongThang({ thang, nam, maNV, maCN, limit = 100 }): Promise<BangLuongRow[]> {
    const m = db();
    const rows = m.blt.filter((b) => {
      if (b.thang !== thang || b.nam !== nam) return false;
      if (maNV && b.maNV !== maNV) return false;
      if (maCN && !m.cthh.some((c) => c.maNV === b.maNV && c.thang === thang && c.nam === nam && c.maCN === maCN)) {
        const nv = m.nv.find((x) => x.maNV === b.maNV);
        if (nv?.maCN !== maCN) return false;
      }
      return true;
    }).sort((a, b) => b.tongHoaHong - a.tongHoaHong || a.maNV - b.maNV).slice(0, limit);
    return rows.map((b) => {
      const nv = m.nv.find((x) => x.maNV === b.maNV);
      const chiTiet: ChiTietHoaHongRow[] = m.cthh.filter((c) => c.maNV === b.maNV && c.thang === thang && c.nam === nam)
        .map((c) => ({ ...c, tenCN: cnName(m, c.maCN) }));
      return { ...b, hoTen: nv?.hoTen ?? `NV #${b.maNV}`, chucVu: nv?.chucVu ?? null, chiTietHoaHong: chiTiet };
    });
  },
  async doiChieuNS1e(thang, nam) {
    const m = db();
    const pad = (x: number) => String(x).padStart(2, "0");
    const dau = `${nam}-${pad(thang)}-01`;
    const last = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
    const cuoi = `${nam}-${pad(thang)}-${pad(last)}`;
    let tongBuoi = 0, saiCu = 0, saiMoi = 0;
    for (const l of m.lh) {
      if (l.trangThai !== "DaHoanThanh" || l.ngay < dau || l.ngay > cuoi) continue;
      tongBuoi++;
      const nv = m.nv.find((x) => x.maNV === l.maPT);
      if (nv && nv.maCN !== l.maCN) saiCu++;
      const ct = getCnAt(m, l.maPT, l.ngay);
      if (!ct || ct.maCN !== l.maCN) saiMoi++;
    }
    return { thang, nam, tongBuoi, saiThietKeCu: saiCu, saiThietKeMoi: saiMoi, tyLeSaiCu: tongBuoi > 0 ? Number(((saiCu / tongBuoi) * 100).toFixed(1)) : 0 };
  },

  // --- Tổng quan, Gói dịch vụ, Tài khoản & Nhật ký ---
  async tongQuan(ngay, maCN) {
    const m = db();
    const { tu, den } = periodRange("thang", ngay);
    const act = m.hvGoi.filter((x) => x.trangThai === "ConHieuLuc" && x.ngayHetHan >= ngay);
    const dtThang = Array.from(m.dtNgay.values()).filter((r) => (!maCN || r.maCN === maCN) && r.ngay >= tu && r.ngay <= den).reduce((s, r) => s + r.doanhThu, 0);
    const ciToday = m.checkIn.filter((c) => (!maCN || c.maCN === maCN) && c.thoiGianVao.slice(0, 10) === ngay).length;
    const lowStock = m.tonKho.filter((t) => (!maCN || t.maCN === maCN) && t.soLuongTon <= (m.sp.find((p) => p.maSP === t.maSP)?.mucTonToiThieu ?? 0)).length;
    return {
      chiNhanh: maCN ? 1 : m.cn.length,
      goiDangKinhDoanh: m.goi.filter((x) => x.trangThai === GOI_TRANG_THAI.dangBan).length,
      hoiVienConGoi: new Set(act.map((x) => x.maHV)).size,
      lichSapToi: m.lh.filter((l) => (!maCN || l.maCN === maCN) && l.trangThai === "DaDat" && l.ngay >= ngay).length,
      sapHetHan7Ngay: act.filter((x) => x.ngayHetHan <= addDays(ngay, 7)).length,
      tongDoanhThuThang: dtThang,
      luotCheckInHomNay: ciToday,
      sanPhamSapHet: lowStock,
    };
  },
  async danhSachGoi({ maCN, q, loai, trangThai }): Promise<GoiDichVu[]> {
    const m = db();
    const coDV = new Set(m.dv.filter((d) => m.cnDv.has(`${maCN}:${d.maDV}`)).map((d) => d.tenDV));
    const k = q ? ci(q) : "";
    return m.goi.filter((x) => (!k || ci(x.tenGoi).includes(k)) && (!loai || x.loaiGoi === loai) && (!trangThai || x.trangThai === trangThai)).map((x) => {
      const thieu = (DICH_VU_YEU_CAU[x.loaiGoi] ?? []).filter((n) => !coDV.has(n));
      const hdIds = new Set(m.hd.filter((h) => h.maCN === maCN).map((h) => h.maHD));
      const daBan = m.cthd.filter((c) => hdIds.has(c.maHD) && c.maGoi === x.maGoi);
      const dangHL = daBan.filter((c) => c.maHVGoi && m.hvGoi.some((g) => g.maHVGoi === c.maHVGoi && g.trangThai === "ConHieuLuc")).length;
      return { ...x, banTaiChiNhanh: thieu.length === 0 && x.trangThai === GOI_TRANG_THAI.dangBan, thieuDichVu: thieu, daBanTaiCN: daBan.length, dangHieuLucTaiCN: dangHL };
    });
  },
  async taoGoi(i: GoiInput) {
    const m = db();
    const maGoi = m.seq.goi++;
    m.goi.push({ maGoi, ...i });
    return { maGoi };
  },
  async suaGoi(maGoi, i) {
    const x = db().goi.find((y) => y.maGoi === maGoi);
    if (!x) throw new AppError("Không tìm thấy gói dịch vụ.", "notfound");
    Object.assign(x, i);
  },
  async xoaGoi(maGoi) {
    const m = db();
    if (m.hvGoi.some((g) => g.maGoi === maGoi) || m.cthd.some((c) => c.maGoi === maGoi)) {
      throw new AppError("Không thể xóa gói đã được mua hoặc đang gắn với hội viên.", "rule");
    }
    m.goi = m.goi.filter((g) => g.maGoi !== maGoi);
  },
  async goiCuaHoiVien(maHV): Promise<GoiCuaToi[]> {
    const m = db();
    const today = todayLocal();
    return m.hvGoi.filter((x) => x.maHV === maHV).map((x) => {
      const gd = m.goi.find((y) => y.maGoi === x.maGoi)!;
      return { maHVGoi: x.maHVGoi, maGoi: x.maGoi, tenGoi: gd.tenGoi, loaiGoi: gd.loaiGoi, ngayBatDau: x.ngayBatDau, ngayHetHan: x.ngayHetHan, soBuoiPTConLai: x.soBuoiPTConLai, trangThai: x.trangThai, conLaiNgay: Math.round((Date.parse(x.ngayHetHan) - Date.parse(today)) / 86400000) };
    }).sort((a, b) => Number(b.trangThai === "ConHieuLuc") - Number(a.trangThai === "ConHieuLuc") || b.ngayHetHan.localeCompare(a.ngayHetHan));
  },
  async timTaiKhoan(ten) {
    const a = (await accounts()).find((x) => x.tenDangNhap === ten);
    return a ? { ...a, dangKhoa: (lockUntil.get(a.maTK) ?? 0) > Date.now() } : null;
  },
  async timTaiKhoanTheoMa(maTK) {
    const a = (await accounts()).find((x) => x.maTK === maTK);
    return a ? { ...a, dangKhoa: (lockUntil.get(a.maTK) ?? 0) > Date.now() } : null;
  },
  async dangNhapThatBai(maTK) {
    const a = (await accounts()).find((x) => x.maTK === maTK);
    if (!a) return;
    a.soLanSai++;
    if (a.soLanSai >= 5) { a.soLanSai = 0; lockUntil.set(maTK, Date.now() + 15 * 60_000); }
  },
  async dangNhapThanhCong(maTK) {
    const a = (await accounts()).find((x) => x.maTK === maTK);
    if (a) { a.soLanSai = 0; a.dangNhapCuoi = nowStr(); lockUntil.delete(maTK); }
  },
  async dsTaiKhoan({ q, vaiTro }) {
    const k = q ? ci(q) : "";
    return (await accounts()).filter((a) => (!vaiTro || a.vaiTro === vaiTro) && (!k || ci(a.tenDangNhap).includes(k) || ci(a.hoTen).includes(k))).map(pub).reverse();
  },
  async taoTaiKhoan(i) {
    const m = db();
    const list = await accounts();
    let hoTen = i.hoTen ?? "";
    let maCN: number | null = null;
    if (["QuanLyCN", "LeTan", "BanHang", "PT"].includes(i.vaiTro)) {
      const nv = m.nv.find((x) => x.maNV === i.maNV);
      if (!nv) throw new AppError("Không tìm thấy nhân viên với mã này.", "notfound");
      hoTen = nv.hoTen; maCN = nv.maCN;
    } else if (i.vaiTro === "HoiVien") {
      const h = m.hv.find((x) => x.maHV === i.maHV);
      if (!h) throw new AppError("Không tìm thấy hội viên với mã này.", "notfound");
      hoTen = h.hoTen;
    }
    if (!hoTen) throw new AppError("Thiếu họ tên cho tài khoản Ban giám đốc.");
    if (list.some((a) => a.tenDangNhap === i.tenDangNhap || (i.maNV && a.maNV === i.maNV) || (i.vaiTro === "HoiVien" && a.maHV === i.maHV)))
      throw new AppError("Tên đăng nhập đã tồn tại hoặc người này đã có tài khoản.");
    const maTK = m.seq.tk++;
    list.push({
      maTK, tenDangNhap: i.tenDangNhap, vaiTro: i.vaiTro, hoTen,
      maNV: i.vaiTro !== "HoiVien" ? i.maNV ?? null : null,
      maHV: i.vaiTro === "HoiVien" ? i.maHV ?? null : null,
      maCN, tenCN: maCN ? cnName(m, maCN) : null,
      trangThai: "HoatDong", dangNhapCuoi: null, ngayTao: todayLocal(), matKhauHash: i.hash, soLanSai: 0, dangKhoa: false,
    });
    return { maTK, hoTen };
  },
  async capNhatMatKhau(maTK, hash) {
    const a = (await accounts()).find((x) => x.maTK === maTK);
    if (a) { a.matKhauHash = hash; a.soLanSai = 0; lockUntil.delete(maTK); }
  },
  async datKhoaTaiKhoan(maTK, khoa) {
    const a = (await accounts()).find((x) => x.maTK === maTK);
    if (a) a.trangThai = khoa ? "Khoa" : "HoatDong";
  },
  async ghiNhatKy(e) {
    const m = db();
    m.nk.unshift({ maNK: m.seq.nk++, thoiGian: nowStr(), tenDangNhap: e.tenDangNhap, vaiTro: e.vaiTro, hanhDong: e.hanhDong, doiTuong: e.doiTuong, maDoiTuong: e.maDoiTuong, chiTiet: e.chiTiet, ip: e.ip });
    if (m.nk.length > 1000) m.nk.length = 1000;
  },
  async dsNhatKy({ q, hanhDong, limit }) {
    const k = q ? ci(q) : "";
    return db().nk.filter((n) => (!hanhDong || n.hanhDong === hanhDong) && (!k || ci(`${n.tenDangNhap ?? ""} ${n.chiTiet ?? ""} ${n.maDoiTuong ?? ""}`).includes(k))).slice(0, limit);
  },
};
