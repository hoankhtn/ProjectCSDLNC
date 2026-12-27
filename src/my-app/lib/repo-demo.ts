// Che do demo: du lieu trong bo nho, chay khi chua cau hinh DB_SERVER / DB_CONNECTION_STRING.
// Mo phong dung cac quy tac cua sp_DatLichHenPT de co the thu giao dien khi chua co SQL Server.
import type { Repo, LichSuFilter } from "./repo";
import { AppError, fromSql } from "./errors";
import { DICH_VU_YEU_CAU, GOI_TRANG_THAI, addDays, overlaps, toMinutes, todayLocal } from "./util";
import { hashPassword } from "./password";
import type { ChiNhanh, DichVuChiNhanh, GoiCuaToi, GoiDichVu, GoiInput, HoiVien, KhungGio, LichHen, NhanVienTaiKhoan, NhatKy, PT, SapHetHanRow, StaffRole, TaiKhoanDangNhap } from "./types";

export const DEMO_PASSWORD = "Demo@12345";

type Goi = { maGoi: number; tenGoi: string; loaiGoi: string; thoiHanThang: number; soBuoiPT: number; giaTien: number; trangThai: string };
type HVGoi = { maHVGoi: number; maHV: number; maGoi: number; ngayBatDau: string; ngayHetHan: string; soBuoiPTConLai: number; trangThai: string };
type LH = { maLH: number; maPT: number; maHV: number; maCN: number; ngay: string; gioBatDau: string; gioKetThuc: string; trangThai: string };
type NV = { maPT: number; hoTen: string; sdt: string; maCN: number };
type Store = {
  cn: ChiNhanh[]; dv: { maDV: number; tenDV: string; loaiDV: string }[]; cnDv: Set<string>;
  goi: Goi[]; hv: (HoiVien & { hang: string })[]; hvGoi: HVGoi[]; pt: NV[]; staff: NhanVienTaiKhoan[]; lh: LH[]; ban: { maCN: number; maGoi: number; dangHL: boolean }[];
  seq: { lh: number; goi: number; tk: number; nk: number; hv: number };
  tk: TaiKhoanDangNhap[] | null;
  nk: NhatKy[];
};

const g = globalThis as unknown as { __fitlifeDemo?: Store };

function seed(): Store {
  const today = todayLocal();
  let s = 7;
  const rnd = (n: number) => { s = (s * 9301 + 49297) % 233280; return Math.floor((s / 233280) * n); };
  const cn: ChiNhanh[] = [
    ["Quận 1", "Quận 1, TP. Hồ Chí Minh", "02838200001"],
    ["Thủ Đức", "Thủ Đức, TP. Hồ Chí Minh", "02838200002"],
    ["Bình Thạnh", "Bình Thạnh, TP. Hồ Chí Minh", "02838200003"],
    ["Hà Nội 1", "Cầu Giấy, Hà Nội", "02438200001"],
  ].map(([t, d, p], i) => ({ maCN: i + 1, tenCN: `FitLife Hub - ${t}`, diaChi: d, sdt: p, gioMoCua: "05:30", gioDongCua: "22:00" }));
  const dvNames: [string, string][] = [
    ["Gym", "Tập luyện"], ["Yoga", "Tập luyện"], ["GroupX", "Tập luyện"], ["Huan luyen vien ca nhan", "PT"],
    ["Spa", "Thư giãn"], ["Sauna", "Thư giãn"], ["Zumba", "Tập luyện"], ["Boxing", "Tập luyện"], ["Locker", "Tiện ích"], ["Massage", "Thư giãn"],
  ];
  const dv = dvNames.map(([tenDV, loaiDV], i) => ({ maDV: i + 1, tenDV, loaiDV }));
  const cnDv = new Set<string>();
  cn.forEach((c) => dv.forEach((d) => {
    // Chi nhánh Hà Nội 1 chưa có Spa/Yoga để thấy rõ phần lọc gói theo chi nhánh.
    if (c.maCN === 4 && (d.tenDV === "Spa" || d.tenDV === "Yoga")) return;
    cnDv.add(`${c.maCN}:${d.maDV}`);
  }));
  const goiRaw: [string, string, number, number, number][] = [
    ["Gym cơ bản 1 tháng", "Gym", 1, 0, 500000], ["Gym 3 tháng", "Gym", 3, 2, 1350000], ["Gym 6 tháng", "Gym", 6, 4, 2500000],
    ["Gym 12 tháng", "Gym", 12, 8, 4600000], ["Yoga 3 tháng", "Yoga", 3, 0, 1600000], ["GroupX 3 tháng", "GroupX", 3, 0, 1450000],
    ["Gym + PT 10 buổi", "PT", 3, 10, 3200000], ["Gym + PT 20 buổi", "PT", 6, 20, 5900000], ["Spa/Sauna 5 lần", "Spa", 2, 0, 900000],
    ["Gym Premium 12 tháng", "Premium", 12, 12, 7500000],
  ];
  const goi: Goi[] = goiRaw.map(([tenGoi, loaiGoi, thoiHanThang, soBuoiPT, giaTien], i) => ({ maGoi: i + 1, tenGoi, loaiGoi, thoiHanThang, soBuoiPT, giaTien, trangThai: GOI_TRANG_THAI.dangBan }));
  const ho = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi"];
  const dem = ["Văn", "Thị", "Minh", "Thanh", "Quốc", "Ngọc", "Hữu", "Gia"];
  const ten = ["An", "Bình", "Châu", "Dũng", "Giang", "Hà", "Khoa", "Lan", "Minh", "Nam", "Oanh", "Phúc", "Quân", "Sơn", "Trang", "Uyên", "Việt", "Yến"];
  const nm = (i: number) => `${ho[i % 8]} ${dem[(i * 3) % 8]} ${ten[(i * 7) % 18]}`;
  const hangs = ["Đồng", "Bạc", "Vàng", "Kim cương", "VIP"];
  const hv = Array.from({ length: 48 }, (_, i) => ({
    maHV: i + 1, hoTen: nm(i + 11), sdt: `08${String(10000000 + i * 7919).slice(0, 8)}`, email: `hv${i + 1}@fitlife.test`,
    tenHang: hangs[i % 5], hang: hangs[i % 5],
  }));
  const pt: NV[] = Array.from({ length: 12 }, (_, i) => ({ maPT: 101 + i, hoTen: "PT " + nm(i + 3), sdt: `09${String(20000000 + i * 4231).slice(0, 8)}`, maCN: (i % 4) + 1 }));
  const staff: NhanVienTaiKhoan[] = [
    ...pt.map((p) => ({ maNV: p.maPT, hoTen: p.hoTen, vaiTro: "PT" as const, maCN: p.maCN })),
    { maNV: 201, hoTen: "Lê tân mẫu", vaiTro: "LeTan", maCN: 1 },
    { maNV: 202, hoTen: "Nhân viên bán hàng mẫu", vaiTro: "NVBH", maCN: 1 },
  ];
  const hvGoi: HVGoi[] = [];
  const ban: Store["ban"] = [];
  hv.forEach((h, i) => {
    const mg = (i % 10) + 1;
    const gd = goi[mg - 1];
    const active = i % 4 !== 3;
    const exp = active ? addDays(today, i < 16 ? rnd(9) : 10 + rnd(40)) : addDays(today, -(5 + rnd(200)));
    hvGoi.push({
      maHVGoi: i + 1, maHV: h.maHV, maGoi: mg, ngayBatDau: addDays(exp, -gd.thoiHanThang * 30), ngayHetHan: exp,
      soBuoiPTConLai: active && gd.soBuoiPT ? 1 + rnd(gd.soBuoiPT) : 0, trangThai: active ? "ConHieuLuc" : "HetHan",
    });
    ban.push({ maCN: (i % 4) + 1, maGoi: mg, dangHL: active });
  });
  // vai hoi vien da gia han (con goi khac het han muon hon)
  hvGoi.push({ maHVGoi: 100, maHV: 1, maGoi: 4, ngayBatDau: today, ngayHetHan: addDays(today, 300), soBuoiPTConLai: 6, trangThai: "ConHieuLuc" });
  hvGoi.push({ maHVGoi: 101, maHV: 2, maGoi: 10, ngayBatDau: today, ngayHetHan: addDays(today, 330), soBuoiPTConLai: 9, trangThai: "ConHieuLuc" });
  ban.push({ maCN: 1, maGoi: 4, dangHL: true }, { maCN: 1, maGoi: 10, dangHL: true });
  const lh: LH[] = [];
  let id = 1;
  for (let i = 0; i < 40; i++) {
    const p = pt[i % 12];
    const past = i < 28;
    const day = past ? addDays(today, -(1 + (i % 25))) : addDays(today, 1 + (i % 6));
    const h0 = 6 + ((i * 3) % 12);
    lh.push({ maLH: id++, maPT: p.maPT, maHV: (i * 5) % 48 + 1, maCN: p.maCN, ngay: day, gioBatDau: `${String(h0).padStart(2, "0")}:00`, gioKetThuc: `${String(h0 + 1).padStart(2, "0")}:00`, trangThai: past ? (i % 7 === 0 ? "DaHuy" : "DaHoanThanh") : "DaDat" });
  }
  return { cn, dv, cnDv, goi, hv, hvGoi, pt, staff, lh, ban, seq: { lh: id, goi: goi.length + 1, tk: 1, nk: 1, hv: hv.length + 1 }, tk: null, nk: [] };
}

const db = (): Store => (g.__fitlifeDemo ??= seed());
const ci = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
const isPT = (m: Store, maPT: number) => m.pt.find((p) => p.maPT === maPT);
const startMs = (l: LH) => new Date(`${l.ngay}T${l.gioBatDau}:00`).getTime();

function toRow(m: Store, l: LH): LichHen {
  return {
    maLH: l.maLH, maPT: l.maPT, tenPT: isPT(m, l.maPT)?.hoTen ?? "", maHV: l.maHV, tenHV: m.hv.find((h) => h.maHV === l.maHV)?.hoTen ?? "",
    maCN: l.maCN, tenCN: m.cn.find((c) => c.maCN === l.maCN)?.tenCN ?? "", ngay: l.ngay, gioBatDau: l.gioBatDau, gioKetThuc: l.gioKetThuc,
    trangThai: l.trangThai, coTheHuy: l.trangThai === "DaDat" && startMs(l) > Date.now(),
  };
}
function toSlot(m: Store, l: LH): KhungGio {
  const r = toRow(m, l);
  return { maLH: r.maLH, maPT: r.maPT, maHV: r.maHV, tenHV: r.tenHV, tenPT: r.tenPT, gioBatDau: r.gioBatDau, gioKetThuc: r.gioKetThuc, trangThai: r.trangThai };
}

const nowStr = () => new Date().toISOString().slice(0, 19).replace("T", " ");
async function accounts(): Promise<TaiKhoanDangNhap[]> {
  const m = db();
  if (!m.tk) {
    const h = await hashPassword(DEMO_PASSWORD);
    const mk = (tenDangNhap: string, vaiTro: TaiKhoanDangNhap["vaiTro"], hoTen: string, maNV: number | null, maHV: number | null): TaiKhoanDangNhap => ({
      maTK: m.seq.tk++, tenDangNhap, vaiTro, hoTen, maNV, maHV, trangThai: "HoatDong", dangNhapCuoi: null, ngayTao: todayLocal(), matKhauHash: h, soLanSai: 0, dangKhoa: false,
    });
    m.tk = [
      mk("quanly@QLCN", "QuanLy", "Quản trị hệ thống", null, null),
      mk("pt101@HLV", "PT", m.pt[0].hoTen, 101, null), mk("pt102@HLV", "PT", m.pt[1].hoTen, 102, null),
      mk("hv1@HV", "HoiVien", m.hv[0].hoTen, null, 1), mk("hv2@HV", "HoiVien", m.hv[1].hoTen, null, 2),
      mk("letan201@LT", "LeTan", "Lê tân mẫu", 201, null),
      mk("nvbh202@NVBH", "NVBH", "Nhân viên bán hàng mẫu", 202, null),
    ];
  }
  return m.tk;
}
const lockUntil = new Map<number, number>();
const pub = ({ matKhauHash: _h, soLanSai: _s, dangKhoa: _d, ...rest }: TaiKhoanDangNhap) => rest;
const busy = (l: LH) => l.trangThai === "DaDat" || l.trangThai === "DaHoanThanh";

export const demoRepo: Repo = {
  mode: "demo",
  async chiNhanh() { return db().cn; },
  async dichVuChiNhanh(maCN): Promise<DichVuChiNhanh[]> {
    const m = db();
    return m.dv.map((d) => ({ ...d, coTaiChiNhanh: m.cnDv.has(`${maCN}:${d.maDV}`) }));
  },
  async datDichVuChiNhanh(maCN, maDV, bat) {
    const m = db();
    if (!m.cn.some((c) => c.maCN === maCN) || !m.dv.some((d) => d.maDV === maDV)) throw new AppError("Chi nhánh hoặc dịch vụ không tồn tại.", "notfound");
    if (bat) m.cnDv.add(`${maCN}:${maDV}`); else m.cnDv.delete(`${maCN}:${maDV}`);
  },
  async nhanVienTheoMa(maNV) {
    return db().staff.find((x) => x.maNV === maNV) ?? null;
  },
  async timNhanVien(vaiTro: StaffRole, q) {
    const k = q ? ci(q) : "";
    return db().staff.filter((x) => x.vaiTro === vaiTro && (!k || ci(x.hoTen).includes(k) || String(x.maNV) === q)).slice(0, 20);
  },
  async timHoiVien(q) {
    const k = ci(q);
    return db().hv.filter((h) => String(h.maHV) === q || ci(h.hoTen).includes(k) || (h.sdt ?? "").includes(q)).slice(0, 10)
      .map(({ maHV, hoTen, sdt, email, tenHang }) => ({ maHV, hoTen, sdt, email, tenHang }));
  },
  async goiPTHoiVien(maHV, ngay) {
    const m = db();
    return m.hvGoi.filter((x) => x.maHV === maHV && x.trangThai === "ConHieuLuc" && x.ngayBatDau <= ngay && x.ngayHetHan >= ngay && x.soBuoiPTConLai > 0)
      .map((x) => ({ maHVGoi: x.maHVGoi, maGoi: x.maGoi, tenGoi: m.goi.find((y) => y.maGoi === x.maGoi)!.tenGoi, ngayBatDau: x.ngayBatDau, ngayHetHan: x.ngayHetHan, soBuoiPTConLai: x.soBuoiPTConLai }));
  },
  async timPT({ maCN, q }): Promise<PT[]> {
    const k = q ? ci(q) : "";
    return db().pt.filter((p) => (!maCN || p.maCN === maCN) && (!k || ci(p.hoTen).includes(k) || String(p.maPT) === q))
      .map(({ maPT, hoTen, sdt }) => ({ maPT, hoTen, sdt }));
  },
  async lichTrongNgay(maPT, maHV, ngay, maCN) {
    const m = db();
    return {
      pt: m.lh.filter((l) => l.maPT === maPT && (!maCN || l.maCN === maCN) && l.ngay === ngay && busy(l)).sort((a, b) => a.gioBatDau.localeCompare(b.gioBatDau)).map((l) => toSlot(m, l)),
      hoiVien: maHV ? m.lh.filter((l) => l.maHV === maHV && (!maCN || l.maCN === maCN) && l.ngay === ngay && busy(l)).sort((a, b) => a.gioBatDau.localeCompare(b.gioBatDau)).map((l) => toSlot(m, l)) : [],
    };
  },
  async datLich(i) {
    const m = db();
    if (toMinutes(i.gioKetThuc) <= toMinutes(i.gioBatDau)) throw fromSql({ number: 51010 });
    if (!m.hv.some((h) => h.maHV === i.maHV)) throw fromSql({ number: 51012 });
    const p = isPT(m, i.maPT);
    if (!p) throw fromSql({ number: 51013 });
    if (p.maCN !== i.maCN) throw fromSql({ number: 51014 });
    if (!m.hvGoi.some((x) => x.maHV === i.maHV && x.trangThai === "ConHieuLuc" && x.ngayBatDau <= i.ngay && x.ngayHetHan >= i.ngay && x.soBuoiPTConLai > 0)) throw fromSql({ number: 51015 });
    if (m.lh.some((l) => l.maPT === i.maPT && l.ngay === i.ngay && busy(l) && overlaps(i.gioBatDau, i.gioKetThuc, l.gioBatDau, l.gioKetThuc))) throw fromSql({ number: 51016 });
    const maLH = m.seq.lh++;
    m.lh.push({ maLH, maPT: i.maPT, maHV: i.maHV, maCN: i.maCN, ngay: i.ngay, gioBatDau: i.gioBatDau, gioKetThuc: i.gioKetThuc, trangThai: "DaDat" });
    return { maLH };
  },
  async lichSu(f: LichSuFilter) {
    const m = db();
    const all = m.lh.filter((l) => (!f.maHV || l.maHV === f.maHV) && (!f.maPT || l.maPT === f.maPT) && (!f.maCN || l.maCN === f.maCN) && (!f.trangThai || l.trangThai === f.trangThai)
      && (!f.tu || l.ngay >= f.tu) && (!f.den || l.ngay <= f.den))
      .sort((a, b) => (b.ngay + b.gioBatDau).localeCompare(a.ngay + a.gioBatDau) || b.maLH - a.maLH);
    const c = (t: string) => all.filter((l) => l.trangThai === t).length;
    return {
      rows: all.slice((f.page - 1) * f.pageSize, f.page * f.pageSize).map((l) => toRow(m, l)),
      total: all.length, page: f.page, pageSize: f.pageSize, tong: { daDat: c("DaDat"), daHoanThanh: c("DaHoanThanh"), daHuy: c("DaHuy") },
    };
  },
  async huyLich(maLH, maHV, maCN) {
    const l = db().lh.find((x) => x.maLH === maLH && (!maHV || x.maHV === maHV) && (!maCN || x.maCN === maCN));
    if (!l) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
    if (l.trangThai !== "DaDat") throw new AppError("Chỉ có thể hủy lịch ở trạng thái “Đã đặt”.", "rule");
    if (startMs(l) <= Date.now()) throw new AppError("Lịch hẹn đã đến giờ hoặc đã qua, không thể hủy.", "rule");
    l.trangThai = "DaHuy";
  },
  async danhSachGoi({ maCN, q, loai, trangThai }): Promise<GoiDichVu[]> {
    const m = db();
    const coDV = new Set(m.dv.filter((d) => m.cnDv.has(`${maCN}:${d.maDV}`)).map((d) => d.tenDV));
    const k = q ? ci(q) : "";
    return m.goi.filter((x) => (!k || ci(x.tenGoi).includes(k)) && (!loai || x.loaiGoi === loai) && (!trangThai || x.trangThai === trangThai)).map((x) => {
      const thieu = (DICH_VU_YEU_CAU[x.loaiGoi] ?? []).filter((n) => !coDV.has(n));
      const b = m.ban.filter((y) => y.maCN === maCN && y.maGoi === x.maGoi);
      return { ...x, banTaiChiNhanh: thieu.length === 0 && x.trangThai === GOI_TRANG_THAI.dangBan, thieuDichVu: thieu, daBanTaiCN: b.length, dangHieuLucTaiCN: b.filter((y) => y.dangHL).length };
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
  async sapHetHan({ ngay, soNgay }) {
    const m = db();
    const end = addDays(ngay, soNgay);
    const rows: SapHetHanRow[] = m.hvGoi.filter((x) => x.trangThai === "ConHieuLuc" && x.ngayHetHan >= ngay && x.ngayHetHan <= end).map((x) => {
      const h = m.hv.find((y) => y.maHV === x.maHV)!;
      const gd = m.goi.find((y) => y.maGoi === x.maGoi)!;
      return {
        maHVGoi: x.maHVGoi, maHV: h.maHV, hoTen: h.hoTen, sdt: h.sdt, email: h.email, tenHang: h.tenHang, maGoi: gd.maGoi, tenGoi: gd.tenGoi, loaiGoi: gd.loaiGoi,
        ngayBatDau: x.ngayBatDau, ngayHetHan: x.ngayHetHan, conLaiNgay: Math.round((Date.parse(x.ngayHetHan) - Date.parse(ngay)) / 86400000),
        soBuoiPTConLai: x.soBuoiPTConLai,
        daGiaHan: m.hvGoi.some((y) => y.maHV === x.maHV && y.trangThai === "ConHieuLuc" && y.maHVGoi !== x.maHVGoi && y.ngayHetHan > x.ngayHetHan),
      };
    }).sort((a, b) => a.ngayHetHan.localeCompare(b.ngayHetHan) || a.hoTen.localeCompare(b.hoTen));
    return { ngayThamChieu: ngay, soNgay, rows };
  },
  async tongQuan(ngay) {
    const m = db();
    const act = m.hvGoi.filter((x) => x.trangThai === "ConHieuLuc" && x.ngayHetHan >= ngay);
    return {
      chiNhanh: m.cn.length, goiDangKinhDoanh: m.goi.filter((x) => x.trangThai === GOI_TRANG_THAI.dangBan).length,
      hoiVienConGoi: new Set(act.map((x) => x.maHV)).size, lichSapToi: m.lh.filter((l) => l.trangThai === "DaDat" && l.ngay >= ngay).length,
      sapHetHan7Ngay: act.filter((x) => x.ngayHetHan <= addDays(ngay, 7)).length,
    };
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
    if (i.vaiTro === "PT" || i.vaiTro === "LeTan" || i.vaiTro === "NVBH") {
      const employee = m.staff.find((x) => x.maNV === i.maNV && x.vaiTro === i.vaiTro);
      if (!employee) throw new AppError("Không tìm thấy nhân viên phù hợp với vai trò này.", "notfound");
      hoTen = employee.hoTen;
    } else if (i.vaiTro === "HoiVien") {
      const h = m.hv.find((x) => x.maHV === i.maHV);
      if (!h) throw new AppError("Không tìm thấy hội viên với mã này.", "notfound");
      hoTen = h.hoTen;
    }
    if (!hoTen) throw new AppError("Thiếu họ tên cho tài khoản quản lý.");
    if (list.some((a) => a.tenDangNhap === i.tenDangNhap || (i.maNV !== undefined && a.maNV === i.maNV) || (i.vaiTro === "HoiVien" && a.maHV === i.maHV)))
      throw new AppError("Tên đăng nhập đã tồn tại hoặc người này đã có tài khoản.");
    const maTK = m.seq.tk++;
    list.push({ maTK, tenDangNhap: i.tenDangNhap, vaiTro: i.vaiTro, hoTen, maNV: i.maNV ?? null, maHV: i.vaiTro === "HoiVien" ? i.maHV ?? null : null, trangThai: "HoatDong", dangNhapCuoi: null, ngayTao: todayLocal(), matKhauHash: i.hash, soLanSai: 0, dangKhoa: false });
    return { maTK, hoTen };
  },
  async dangKyHoiVien(i) {
    const m = db();
    const list = await accounts();
    if (m.hv.some((h) => h.sdt === i.sdt)) throw new AppError("Số điện thoại đã được đăng ký.");
    if (i.email && m.hv.some((h) => h.email?.toLowerCase() === i.email?.toLowerCase())) throw new AppError("Email đã được đăng ký.");
    if (list.some((a) => a.tenDangNhap.toLowerCase() === i.tenDangNhap.toLowerCase())) throw new AppError("Tên đăng nhập đã tồn tại.");
    const maHV = m.seq.hv++;
    const maTK = m.seq.tk++;
    m.hv.push({ maHV, hoTen: i.hoTen, sdt: i.sdt, email: i.email, tenHang: null, hang: "" });
    list.push({
      maTK, tenDangNhap: i.tenDangNhap, vaiTro: "HoiVien", hoTen: i.hoTen, maNV: null, maHV,
      trangThai: "HoatDong", dangNhapCuoi: null, ngayTao: todayLocal(), matKhauHash: i.hash, soLanSai: 0, dangKhoa: false,
    });
    return { maTK, maHV, hoTen: i.hoTen };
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
