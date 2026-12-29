export type ChiNhanh = {
  maCN: number;
  tenCN: string;
  diaChi: string | null;
  sdt: string | null;
  gioMoCua: string | null; // HH:MM
  gioDongCua: string | null;
};

export type DichVuChiNhanh = {
  maDV: number;
  tenDV: string;
  loaiDV: string | null;
  coTaiChiNhanh: boolean;
};

export type HoiVien = {
  maHV: number;
  hoTen: string;
  sdt: string | null;
  email: string | null;
  cccd?: string | null;
  tenHang: string | null;
  tongChiTieuNam?: number;
  diemLoyalty?: number;
};

export type HoiVienProfile = HoiVien & {
  gioiTinh: string | null;
  ngaySinh: string | null;
  ngayDangKy: string;
  maHang: number | null;
  nguongHienTai: number;
  hangTiepTheo: string | null;
  nguongTiepTheo: number | null;
  lichSuDiem: { maLS: number; thoiDiem: string; diemCong: number; maHD: number | null }[];
  checkInGanDay: CheckInRow[];
};

export type GoiPTHoiVien = {
  maHVGoi: number;
  maGoi: number;
  tenGoi: string;
  ngayBatDau: string;
  ngayHetHan: string;
  soBuoiPTConLai: number;
};

export type PT = {
  maPT: number;
  hoTen: string;
  sdt: string | null;
  maCN?: number;
  tenCN?: string;
};

export type KhungGio = {
  maLH: number;
  maPT: number;
  maHV: number;
  tenHV: string;
  tenPT: string;
  gioBatDau: string;
  gioKetThuc: string;
  trangThai: string;
};

export type DatLichInput = {
  maPT: number;
  maHV: number;
  maCN: number;
  ngay: string; // YYYY-MM-DD
  gioBatDau: string; // HH:MM
  gioKetThuc: string;
};

export type LichHen = {
  maLH: number;
  maPT: number;
  tenPT: string;
  maHV: number;
  tenHV: string;
  maCN: number;
  tenCN: string;
  ngay: string;
  gioBatDau: string;
  gioKetThuc: string;
  trangThai: "DaDat" | "DaHoanThanh" | "DaHuy" | string;
  coTheHuy: boolean;
  coTheHoanThanh?: boolean;
  daDanhGia?: boolean;
  soSao?: number | null;
};

export type LichSuKetQua = {
  rows: LichHen[];
  total: number;
  page: number;
  pageSize: number;
  tong: { daDat: number; daHoanThanh: number; daHuy: number };
};

export type GoiDichVu = {
  maGoi: number;
  tenGoi: string;
  loaiGoi: string | null;
  thoiHanThang: number;
  soBuoiPT: number;
  giaTien: number;
  trangThai: string;
  banTaiChiNhanh: boolean;
  thieuDichVu: string[];
  daBanTaiCN: number;
  dangHieuLucTaiCN: number;
};

export type GoiInput = {
  tenGoi: string;
  loaiGoi: string;
  thoiHanThang: number;
  soBuoiPT: number;
  giaTien: number;
  trangThai: string;
};

export type SapHetHanRow = {
  maHVGoi: number;
  maHV: number;
  hoTen: string;
  sdt: string | null;
  email: string | null;
  tenHang: string | null;
  maGoi: number;
  tenGoi: string;
  loaiGoi: string | null;
  ngayBatDau: string;
  ngayHetHan: string;
  conLaiNgay: number;
  soBuoiPTConLai: number;
  daGiaHan: boolean;
};

export type SapHetHanKetQua = {
  ngayThamChieu: string;
  soNgay: number;
  elapsedMs: number;
  rows: SapHetHanRow[];
};

export type KhongQuayLaiRow = {
  maHV: number;
  hoTen: string;
  sdt: string | null;
  email: string | null;
  tenHang: string | null;
  lanCheckInCuoi: string | null;
  soNgayVang: number | null;
  tenCNGanNhat: string | null;
};

export type TongQuan = {
  chiNhanh: number;
  goiDangKinhDoanh: number;
  hoiVienConGoi: number;
  lichSapToi: number;
  sapHetHan7Ngay: number;
  tongDoanhThuThang?: number;
  luotCheckInHomNay?: number;
  sanPhamSapHet?: number;
};

// --- Roles theo ERD (chuyen biet hoa NHAN_VIEN) + 2 cap Cong ty / Chi nhanh ---
export type Role = "BanGiamDoc" | "QuanLyCN" | "LeTan" | "BanHang" | "PT" | "HoiVien";

export const ALL_ROLES: Role[] = ["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang", "PT", "HoiVien"];
export const BRANCH_ROLES: Role[] = ["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang"];
export const STAFF_NV_ROLES: Role[] = ["QuanLyCN", "LeTan", "BanHang", "PT"];

export type Me = {
  maTK: number;
  tenDangNhap: string;
  vaiTro: Role;
  hoTen: string;
  maNV: number | null;
  maHV: number | null;
  maCN: number | null;
  tenCN: string | null;
};

export type TaiKhoan = {
  maTK: number;
  tenDangNhap: string;
  vaiTro: Role;
  hoTen: string;
  maNV: number | null;
  maHV: number | null;
  maCN?: number | null;
  tenCN?: string | null;
  trangThai: "HoatDong" | "Khoa";
  dangNhapCuoi: string | null;
  ngayTao: string;
};

export type TaiKhoanDangNhap = TaiKhoan & { matKhauHash: string; soLanSai: number; dangKhoa: boolean };

export type NhatKy = {
  maNK: number;
  thoiGian: string;
  tenDangNhap: string | null;
  vaiTro: string | null;
  hanhDong: string;
  doiTuong: string | null;
  maDoiTuong: string | null;
  chiTiet: string | null;
  ip: string | null;
};

export type GoiCuaToi = {
  maHVGoi: number;
  maGoi: number;
  tenGoi: string;
  loaiGoi: string | null;
  ngayBatDau: string;
  ngayHetHan: string;
  soBuoiPTConLai: number;
  trangThai: string;
  conLaiNgay: number;
};

// --- Vấn đề 1 & 3: Thiết bị, Check-in/out & khung giờ ---
export type ThietBi = {
  maTB: number;
  maCN: number;
  tenCN: string;
  tenTB: string;
  loaiTB: string | null;
};

export type CheckInRow = {
  maCheckIn: number;
  maHV: number;
  tenHV: string;
  maCN: number;
  tenCN: string;
  maTB: number;
  tenTB: string;
  thoiGianVao: string;
  thoiGianRa: string | null;
};

export type CheckInTheoGio = {
  gio: number;
  soLuot: number;
  soHoiVien: number;
};

export type CheckInBaoCao = {
  ngay: string;
  maCN: number;
  tongLuot: number;
  dangTrongPhong: number;
  elapsedMs: number;
  theoGio: CheckInTheoGio[];
  rows: CheckInRow[];
};

export type CheckInKetQua = {
  maCheckIn: number;
  maCN: number;
  tenCN: string;
  maHV: number;
  tenHV: string;
  thoiGianVao: string;
  elapsedMs: number;
  goiHopLe?: string | null;
};

// --- Cấp Chi nhánh & Công ty: Doanh thu ---
export type KyDoanhThu = "ngay" | "thang" | "quy" | "nam";

export type DoanhThuDiem = {
  nhan: string;
  soHoaDon: number;
  doanhThu: number;
};

export type DoanhThuChiNhanhBaoCao = {
  ky: KyDoanhThu;
  maCN: number;
  tu: string;
  den: string;
  tongDoanhThu: number;
  tongHoaDon: number;
  nguon: "TH_DOANH_THU_NGAY";
  elapsedMs: number;
  doiSoatHoaDon: { tongHoaDon: number; tongDoanhThu: number; elapsedMs: number; khop: boolean } | null;
  series: DoanhThuDiem[];
};

export type SoSanhChiNhanhRow = {
  maCN: number;
  tenCN: string;
  soHoaDon: number;
  doanhThu: number;
  tyTrong: number;
  luotCheckIn: number;
};

export type DoanhThuCongTyBaoCao = {
  ky: KyDoanhThu;
  tu: string;
  den: string;
  tongDoanhThu: number;
  tongHoaDon: number;
  tongCheckIn: number;
  elapsedMs: number;
  chiNhanh: SoSanhChiNhanhRow[];
};

// --- Cấp Chi nhánh: Bán chạy & Tồn kho ---
export type BanChayRow = {
  ma: number;
  ten: string;
  loai: string | null;
  soLuong: number;
  doanhThu: number;
};

export type BanChayBaoCao = {
  maCN: number;
  tu: string;
  den: string;
  goi: BanChayRow[];
  sanPham: BanChayRow[];
  hoTroSanPhamHoaDon: boolean;
};

export type TonKhoRow = {
  maSP: number;
  tenSP: string;
  loai: string | null;
  giaBan: number;
  mucTonToiThieu: number;
  maCN: number;
  soLuongTon: number;
  sapHet: boolean;
};

export type SanPhamInput = {
  tenSP: string;
  loai: string | null;
  giaBan: number;
  mucTonToiThieu: number;
};

export type HoiVienInput = {
  hoTen: string;
  sdt: string | null;
  email: string | null;
  cccd: string | null;
  gioiTinh: string | null;
  ngaySinh: string | null;
};

export type NhanVienInput = {
  maCN: number;
  hoTen: string;
  sdt: string | null;
  chucVu: string | null;
  ngayVaoLam: string;
  trangThai: string;
  luongCoBan: number;
};

// --- Cấp Chi nhánh: Hiệu suất HLV ---
export type HieuSuatPTRow = {
  maPT: number;
  hoTen: string;
  sdt: string | null;
  soBuoiHoanThanh: number;
  soBuoiDaDat: number;
  soBuoiHuy: number;
  tongHoaHong: number;
  diemDanhGia: number | null;
  soLuotDanhGia: number;
};

// --- Vấn đề 4: Thanh toán, Gói top 6 tháng, Phân bổ hạng & Đối soát đêm ---
export type ThanhToanGoiInput = {
  maHV: number;
  maCN: number;
  maGoi: number;
  hinhThucThanhToan: "Tien mat" | "VNPay" | "The";
  giamGia: number;
  maNV: number;
};

export type ThanhToanSanPhamInput = {
  maHV: number;
  maCN: number;
  maSP: number;
  soLuong: number;
  hinhThucThanhToan: "Tien mat" | "VNPay" | "The";
  giamGia: number;
  maNV: number;
};

export type ThanhToanKetQua = {
  maHD: number;
  maHVGoi?: number;
  tongTien: number;
  diemCong: number;
  tenHangMoi: string | null;
  elapsedMs: number;
  thongBao: string;
};

export type HoaDonGanDay = {
  maHD: number;
  ngayLap: string;
  maHV: number;
  tenHV: string;
  maNV: number;
  tenNV: string;
  maCN: number;
  tenCN: string;
  tongTien: number;
  hinhThucThanhToan: string | null;
  noiDung: string;
};

export type TopGoi6ThangRow = {
  maGoi: number;
  tenGoi: string;
  loaiGoi: string | null;
  soLuongBan: number;
  doanhThu: number;
  tyTrong: number;
};

export type PhanBoHangRow = {
  maHang: number;
  tenHang: string;
  nguongChiTieuToiThieu: number;
  soHoiVien: number;
  tyLe: number;
  chiTieuTB: number;
};

export type NhatKyDoiSoatRow = {
  maDoiSoat: number;
  thoiDiem: string;
  maHV: number;
  hoTen: string;
  chiTieuCu: number;
  chiTieuMoi: number;
  diemCu: number;
  diemMoi: number;
  tenHangCu: string | null;
  tenHangMoi: string | null;
  ghiChu: string | null;
};

// --- Vấn đề 5: Nhân sự toàn hệ thống, Điều chuyển, Lương & Hoa hồng ---
export type NhanVien = {
  maNV: number;
  hoTen: string;
  sdt: string | null;
  chucVu: string | null;
  maCN: number;
  tenCN: string;
  ngayVaoLam: string;
  trangThai: string;
  luongCoBan: number;
};

export type LichSuCongTac = {
  maNV: number;
  ngayBatDau: string;
  ngayKetThuc: string | null;
  maCN: number;
  tenCN: string;
  chucVu: string | null;
};

export type LichSuLuong = {
  maNV: number;
  ngayHieuLuc: string;
  ngayHetHieuLuc: string | null;
  mucLuong: number;
};

export type BangLuongRow = {
  maNV: number;
  hoTen: string;
  chucVu: string | null;
  thang: number;
  nam: number;
  luongCoBan: number;
  tongHoaHong: number;
  tongThucLanh: number;
  chiTietHoaHong: ChiTietHoaHongRow[];
};

export type ChiTietHoaHongRow = {
  maNV: number;
  thang: number;
  nam: number;
  maCN: number;
  tenCN: string;
  maChinhSach: number;
  soBuoi: number;
  donGia: number;
  thanhTien: number;
};

export type TinhLuongKetQua = {
  thang: number;
  nam: number;
  soBangLuong: number;
  soDongHoaHong: number;
  tongBuoiPT: number;
  tongHoaHong: number;
  elapsedMs: number;
};

export type DoiChieuNS1e = {
  thang: number;
  nam: number;
  tongBuoi: number;
  saiThietKeCu: number;
  saiThietKeMoi: number;
  tyLeSaiCu: number;
};
