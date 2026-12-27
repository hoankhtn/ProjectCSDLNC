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
  tenHang: string | null;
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
  rows: SapHetHanRow[];
};

export type TongQuan = {
  chiNhanh: number;
  goiDangKinhDoanh: number;
  hoiVienConGoi: number;
  lichSapToi: number;
  sapHetHan7Ngay: number;
};

export type Role = "QuanLy" | "PT" | "HoiVien" | "LeTan" | "NVBH";
export type StaffRole = "PT" | "LeTan" | "NVBH";

export type NhanVienTaiKhoan = {
  maNV: number;
  hoTen: string;
  vaiTro: StaffRole;
  maCN: number;
};

export type Me = { maTK: number; tenDangNhap: string; vaiTro: Role; hoTen: string; maNV: number | null; maHV: number | null };

export type TaiKhoan = {
  maTK: number; tenDangNhap: string; vaiTro: Role; hoTen: string; maNV: number | null; maHV: number | null;
  trangThai: "HoatDong" | "Khoa"; dangNhapCuoi: string | null; ngayTao: string;
};

export type TaiKhoanDangNhap = TaiKhoan & { matKhauHash: string; soLanSai: number; dangKhoa: boolean };

export type NhatKy = {
  maNK: number; thoiGian: string; tenDangNhap: string | null; vaiTro: string | null;
  hanhDong: string; doiTuong: string | null; maDoiTuong: string | null; chiTiet: string | null; ip: string | null;
};

export type GoiCuaToi = {
  maHVGoi: number; maGoi: number; tenGoi: string; loaiGoi: string | null; ngayBatDau: string; ngayHetHan: string;
  soBuoiPTConLai: number; trangThai: string; conLaiNgay: number;
};
