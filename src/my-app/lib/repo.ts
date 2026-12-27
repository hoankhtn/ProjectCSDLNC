import type {
  ChiNhanh, DatLichInput, DichVuChiNhanh, GoiDichVu, GoiInput, GoiPTHoiVien, HoiVien,
  KhungGio, LichSuKetQua, PT, SapHetHanKetQua, TongQuan, TaiKhoan, TaiKhoanDangNhap, NhatKy, GoiCuaToi, Role,
} from "./types";
import { hasDb } from "./db";
import { sqlRepo } from "./repo-sql";
import { demoRepo } from "./repo-demo";

export type LichSuFilter = {
  maHV?: number; maPT?: number; trangThai?: string; tu?: string; den?: string; page: number; pageSize: number;
};

export interface Repo {
  mode: "sqlserver" | "demo";
  chiNhanh(): Promise<ChiNhanh[]>;
  dichVuChiNhanh(maCN: number): Promise<DichVuChiNhanh[]>;
  datDichVuChiNhanh(maCN: number, maDV: number, bat: boolean): Promise<void>;
  timHoiVien(q: string): Promise<HoiVien[]>;
  goiPTHoiVien(maHV: number, ngay: string): Promise<GoiPTHoiVien[]>;
  timPT(o: { maCN?: number; ngay?: string; q?: string }): Promise<PT[]>;
  lichTrongNgay(maPT: number, maHV: number | undefined, ngay: string): Promise<{ pt: KhungGio[]; hoiVien: KhungGio[] }>;
  datLich(i: DatLichInput): Promise<{ maLH: number }>;
  lichSu(f: LichSuFilter): Promise<LichSuKetQua>;
  /** maHV: neu co thi chi huy duoc lich cua chinh hoi vien do. */
  huyLich(maLH: number, maHV?: number): Promise<void>;
  goiCuaHoiVien(maHV: number): Promise<GoiCuaToi[]>;
  // --- tai khoan & nhat ky ---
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
  danhSachGoi(o: { maCN: number; q?: string; loai?: string; trangThai?: string }): Promise<GoiDichVu[]>;
  taoGoi(i: GoiInput): Promise<{ maGoi: number }>;
  suaGoi(maGoi: number, i: Partial<GoiInput>): Promise<void>;
  sapHetHan(o: { ngay: string; soNgay: number }): Promise<SapHetHanKetQua>;
  tongQuan(ngay: string): Promise<TongQuan>;
}

export const repo: Repo = hasDb ? sqlRepo : demoRepo;
