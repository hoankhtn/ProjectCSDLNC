import type {
  ChiNhanh, DatLichInput, DichVuChiNhanh, GoiDichVu, GoiInput, GoiPTHoiVien, HoiVien, HoiVienProfile,
  KhungGio, LichSuKetQua, PT, SapHetHanKetQua, KhongQuayLaiRow, TongQuan, TaiKhoan, TaiKhoanDangNhap,
  NhatKy, GoiCuaToi, Role, ThietBi, CheckInKetQua, CheckInBaoCao, KyDoanhThu, DoanhThuChiNhanhBaoCao,
  DoanhThuCongTyBaoCao, BanChayBaoCao, TonKhoRow, HieuSuatPTRow, ThanhToanGoiInput, ThanhToanSanPhamInput,
  ThanhToanKetQua, HoaDonGanDay, TopGoi6ThangRow, PhanBoHangRow, NhatKyDoiSoatRow, NhanVien,
  LichSuCongTac, LichSuLuong, BangLuongRow, TinhLuongKetQua, DoiChieuNS1e,
  HoiVienInput, NhanVienInput, SanPhamInput,
} from "./types";
import { hasDb } from "./db";
import { sqlRepo } from "./repo-sql";
import { demoRepo } from "./repo-demo";

export type LichSuFilter = {
  maHV?: number; maPT?: number; maCN?: number; trangThai?: string; tu?: string; den?: string; page: number; pageSize: number;
};

export interface Repo {
  mode: "sqlserver" | "demo";
  chiNhanh(): Promise<ChiNhanh[]>;
  taoChiNhanh(i: Omit<ChiNhanh, "maCN">): Promise<{ maCN: number }>;
  suaChiNhanh(maCN: number, i: Partial<Omit<ChiNhanh, "maCN">>): Promise<void>;
  xoaChiNhanh(maCN: number): Promise<void>;
  dichVuChiNhanh(maCN: number): Promise<DichVuChiNhanh[]>;
  datDichVuChiNhanh(maCN: number, maDV: number, bat: boolean): Promise<void>;
  timHoiVien(q: string): Promise<HoiVien[]>;
  dsHoiVien(q?: string): Promise<HoiVien[]>;
  taoHoiVien(i: HoiVienInput): Promise<{ maHV: number }>;
  suaHoiVien(maHV: number, i: Partial<HoiVienInput>): Promise<void>;
  xoaHoiVien(maHV: number): Promise<void>;
  hoSoHoiVien(maHV: number): Promise<HoiVienProfile | null>;
  goiPTHoiVien(maHV: number, ngay: string): Promise<GoiPTHoiVien[]>;
  timPT(o: { maCN?: number; ngay?: string; q?: string }): Promise<PT[]>;
  lichTrongNgay(maPT: number, maHV: number | undefined, ngay: string): Promise<{ pt: KhungGio[]; hoiVien: KhungGio[] }>;
  datLich(i: DatLichInput): Promise<{ maLH: number }>;
  lichSu(f: LichSuFilter): Promise<LichSuKetQua>;
  huyLich(maLH: number, maHV?: number, maCN?: number): Promise<void>;
  hoanThanhLich(maLH: number, actor: { maPT?: number; maCN?: number }): Promise<void>;
  danhGiaLich(maLH: number, maHV: number, soSao: number, nhanXet?: string): Promise<void>;
  goiCuaHoiVien(maHV: number): Promise<GoiCuaToi[]>;

  // --- Vấn đề 1 & 3: Check-in / Check-out & khung giờ ---
  thietBiChiNhanh(maCN: number): Promise<ThietBi[]>;
  checkIn(maHV: number, maTB: number): Promise<CheckInKetQua>;
  checkOut(maHV: number): Promise<{ maCheckIn: number; thoiGianRa: string }>;
  baoCaoCheckIn(maCN: number, ngay: string, gio?: number): Promise<CheckInBaoCao>;

  // --- Cấp Chi nhánh: Doanh thu, bán chạy, tồn kho, hiệu suất PT, chưa quay lại ---
  doanhThuChiNhanh(o: { maCN: number; ky: KyDoanhThu; ngay: string; doiSoat?: boolean }): Promise<DoanhThuChiNhanhBaoCao>;
  banChayChiNhanh(o: { maCN: number; tu: string; den: string }): Promise<BanChayBaoCao>;
  tonKhoChiNhanh(o: { maCN: number; loai?: string; sapHet?: boolean; q?: string }): Promise<TonKhoRow[]>;
  dsSanPham(q?: string): Promise<TonKhoRow[]>;
  taoSanPham(i: SanPhamInput): Promise<{ maSP: number }>;
  suaSanPham(maSP: number, i: Partial<SanPhamInput>): Promise<void>;
  xoaSanPham(maSP: number): Promise<void>;
  dieuChinhTonKho(maSP: number, maCN: number, soLuongThayDoi: number): Promise<TonKhoRow>;
  hieuSuatPTChiNhanh(o: { maCN: number; thang: number; nam: number }): Promise<HieuSuatPTRow[]>;
  sapHetHan(o: { ngay: string; soNgay: number; maCN?: number }): Promise<SapHetHanKetQua>;
  lauNgayChuaQuayLai(o: { ngay: string; soNgay: number; maCN?: number }): Promise<KhongQuayLaiRow[]>;

  // --- Vấn đề 4: Thanh toán, Top 6 tháng, Phân bổ hạng & Đối soát đêm ---
  thanhToanGoiTap(i: ThanhToanGoiInput): Promise<ThanhToanKetQua>;
  banSanPham(i: ThanhToanSanPhamInput): Promise<ThanhToanKetQua>;
  hoaDonGanDay(o: { maCN?: number; limit?: number }): Promise<HoaDonGanDay[]>;
  doanhThuCongTy(o: { ky: KyDoanhThu; ngay: string }): Promise<DoanhThuCongTyBaoCao>;
  topGoi6Thang(ngay: string): Promise<TopGoi6ThangRow[]>;
  phanBoHang(): Promise<PhanBoHangRow[]>;
  nhatKyDoiSoat(limit?: number): Promise<NhatKyDoiSoatRow[]>;
  chayDoiSoatDem(ngay?: string): Promise<{ ngayDoiSoat: string; soHoiVienDieuChinh: number; elapsedMs: number }>;

  // --- Vấn đề 5: Nhân sự toàn hệ thống, Điều chuyển, Lương & Hoa hồng ---
  dsNhanVien(o: { maCN?: number; chucVu?: string; trangThai?: string; q?: string; limit?: number }): Promise<NhanVien[]>;
  taoNhanVien(i: NhanVienInput): Promise<{ maNV: number }>;
  suaNhanVien(maNV: number, i: Partial<NhanVienInput>): Promise<void>;
  xoaNhanVien(maNV: number): Promise<void>;
  timNhanVien(maNV: number): Promise<NhanVien | null>;
  lichSuCongTac(maNV: number): Promise<LichSuCongTac[]>;
  chiNhanhTaiThoiDiem(maNV: number, ngay: string): Promise<{ maCN: number; tenCN: string; chucVu: string | null } | null>;
  ptTaiChiNhanhNgay(maCN: number, ngay: string): Promise<{ maNV: number; hoTen: string; chucVu: string | null; ngayBatDau: string; ngayKetThuc: string | null }[]>;
  dieuChuyenNhanVien(i: { maNV: number; maCNMoi: number; ngayChuyen: string; chucVuMoi?: string | null }): Promise<void>;
  lichSuLuong(maNV: number): Promise<LichSuLuong[]>;
  capNhatLuong(i: { maNV: number; mucLuongMoi: number; ngayHieuLuc: string }): Promise<void>;
  tinhLuongThang(thang: number, nam: number): Promise<TinhLuongKetQua>;
  bangLuongThang(o: { thang: number; nam: number; maNV?: number; maCN?: number; limit?: number }): Promise<BangLuongRow[]>;
  doiChieuNS1e(thang: number, nam: number): Promise<DoiChieuNS1e>;

  // --- Tổng quan, Gói dịch vụ, Tài khoản & Nhật ký ---
  tongQuan(ngay: string, maCN?: number): Promise<TongQuan>;
  danhSachGoi(o: { maCN: number; q?: string; loai?: string; trangThai?: string }): Promise<GoiDichVu[]>;
  taoGoi(i: GoiInput): Promise<{ maGoi: number }>;
  suaGoi(maGoi: number, i: Partial<GoiInput>): Promise<void>;
  xoaGoi(maGoi: number): Promise<void>;

  timTaiKhoan(tenDangNhap: string): Promise<TaiKhoanDangNhap | null>;
  timTaiKhoanTheoMa(maTK: number): Promise<TaiKhoanDangNhap | null>;
  dangNhapThatBai(maTK: number): Promise<void>;
  dangNhapThanhCong(maTK: number): Promise<void>;
  dsTaiKhoan(o: { q?: string; vaiTro?: Role }): Promise<TaiKhoan[]>;
  taoTaiKhoan(i: { tenDangNhap: string; hash: string; vaiTro: Role; hoTen?: string; maNV?: number; maHV?: number }): Promise<{ maTK: number; hoTen: string }>;
  capNhatMatKhau(maTK: number, hash: string): Promise<void>;
  datKhoaTaiKhoan(maTK: number, khoa: boolean): Promise<void>;
  ghiNhatKy(e: { maTK: number | null; tenDangNhap: string | null; vaiTro: string | null; hanhDong: string; doiTuong: string | null; maDoiTuong: string | null; chiTiet: string | null; ip: string | null }): Promise<void>;
  dsNhatKy(o: { q?: string; hanhDong?: string; limit: number }): Promise<NhatKy[]>;
}

export const repo: Repo = hasDb ? sqlRepo : demoRepo;
