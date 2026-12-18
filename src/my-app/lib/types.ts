export type PayKind = "tienmat" | "vnpay" | "the" | "khac";
export type Pay = { text: string; kind: PayKind };
export type StockStatus = "con" | "sap_het" | "het";

export type Me = {
  maNV: number;
  hoTen: string;
  chucVu: string;
  maCN: number;
  chiNhanh: { ma: number; ten: string; label: string };
  pointVnd: number;
};

export type InventoryItem = {
  maSP: number;
  code: string;
  ten: string;
  loai: string;
  giaBan: number;
  mucToiThieu: number;
  ton: number;
  trangThai: StockStatus;
};

export type InvoiceRow = {
  maHD: number;
  ngayLap: string; // ISO, giờ địa phương của SQL Server được gắn nhãn UTC -> chỉ cắt chuỗi, không đổi múi giờ
  tong: number;
  giam: number;
  pay: Pay;
  hoTen: string;
  sanPham: string;
};

export type DashboardData = {
  ngay: string; // yyyy-mm-dd
  doanhThu: number;
  soHoaDon: number;
  methods: { tienMat: number; vnpay: number; the: number };
  spBan: number;
  topLoai: string | null;
  sapHet: number;
  donChoXacNhan: number;
  hoaDonGanDay: InvoiceRow[];
  sapHetList: { ten: string; ton: number; mucToiThieu: number }[];
};

export type MemberPackage = {
  ten: string;
  loai: string;
  hieuLuc: string;
  badge: { text: string; kind: "ok" | "off" };
  active: boolean;
  hetHan: string;
};

export type MemberInfo = {
  maHV: number;
  hoTen: string;
  sdt: string | null;
  ngayDangKy: string;
  hang: string | null;
  diem: number;
  chiTieuQuyDoi: number;
  hanGoiTap: string | null;
  goi: MemberPackage[];
  hoaDon: { maHD: number; ngayLap: string; tong: number; pay: Pay }[];
};

export type MemberLite = { maHV: number; hoTen: string; hang: string | null; diem: number };

export type OrderStatus = "ChoXacNhan" | "DaXacNhan" | "DaHoanTat" | "TuChoi";

export type OrderRow = {
  maDon: number;
  ngayDat: string;
  trangThai: OrderStatus;
  maHV: number;
  hoTen: string;
  sanPham: string;
  tong: number;
  thieuHang: boolean;
};

export type OrderLine = {
  maSP: number;
  code: string;
  ten: string;
  loai: string;
  giaBan: number;
  soLuong: number;
  ton: number;
  du: boolean;
  thanhTien: number;
};

export type OrderDetail = {
  maDon: number;
  ngayDat: string;
  trangThai: OrderStatus;
  lyDoTuChoi: string | null;
  maHD: number | null;
  hoiVien: { maHV: number; hoTen: string; sdt: string | null; hang: string | null; diem: number };
  lines: OrderLine[];
  tamTinh: number;
  thieuHang: boolean;
};

export type CreateInvoiceBody = {
  maHV: number;
  hinhThuc: string;
  giamGiaPhanTram: number;
  items: { maSP: number; soLuong: number }[];
};

export type CreatedInvoice = {
  maHD: number;
  ngayLap: string;
  hoiVien: { maHV: number; hoTen: string };
  nhanVien: string;
  chiNhanh: string;
  lines: { maSP: number; ten: string; soLuong: number; donGia: number; thanhTien: number }[];
  tamTinh: number;
  giamGiaPhanTram: number;
  tienGiam: number;
  tong: number;
  hinhThuc: string;
  diemCong: number;
  diemMoi: number;
};
