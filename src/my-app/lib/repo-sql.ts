import { query, money, sql } from "./db";
import type { Repo, LichSuFilter } from "./repo";
import { AppError, fromSql } from "./errors";
import { DICH_VU_YEU_CAU, GOI_TRANG_THAI, addDays, periodRange } from "./util";
import type {
  BangLuongRow, ChiNhanh, ChiTietHoaHongRow, CheckInBaoCao, CheckInRow, CheckInTheoGio,
  DichVuChiNhanh, DoiChieuNS1e, GoiCuaToi, GoiDichVu, GoiPTHoiVien, HieuSuatPTRow,
  HoaDonGanDay, HoiVien, HoiVienProfile, KhongQuayLaiRow, KhungGio, LichHen,
  LichSuCongTac, LichSuLuong, NhanVien, NhatKy, NhatKyDoiSoatRow, PT, PhanBoHangRow,
  SapHetHanRow, TaiKhoan, TaiKhoanDangNhap, ThietBi, TonKhoRow, TongQuan, TopGoi6ThangRow,
} from "./types";

const TK_SELECT = `SELECT tk.MaTK AS maTK, tk.TenDangNhap AS tenDangNhap, tk.VaiTro AS vaiTro, tk.HoTen AS hoTen,
  tk.MaNV AS maNV, tk.MaHV AS maHV, nv.MaCN AS maCN, cn.TenCN AS tenCN,
  tk.TrangThai AS trangThai, CONVERT(varchar(19), tk.DangNhapCuoi, 120) AS dangNhapCuoi,
  CONVERT(varchar(10), tk.NgayTao, 23) AS ngayTao,
  tk.MatKhauHash AS matKhauHash, tk.SoLanSaiLienTiep AS soLanSai,
  CAST(CASE WHEN tk.KhoaDen > SYSDATETIME() THEN 1 ELSE 0 END AS bit) AS dangKhoa
  FROM dbo.TAI_KHOAN tk
  LEFT JOIN dbo.NHAN_VIEN nv ON nv.MaNV = tk.MaNV
  LEFT JOIN dbo.CHI_NHANH cn ON cn.MaCN = nv.MaCN`;

const like = (q: string) => "%" + q.replace(/[%_[]/g, (c) => `[${c}]`) + "%";
const D = (p: string) => `CONVERT(date, ${p}, 23)`;
const START_AT = (a: string) =>
  `DATEADD(SECOND, DATEDIFF(SECOND, CONVERT(time(0),'00:00:00'), ${a}.GioBatDau), CAST(${a}.NgayGio AS datetime2(0)))`;

async function wrap<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw fromSql(e);
  }
}

async function tableExists(name: string): Promise<boolean> {
  const r = await query<{ ok: number }>(`SELECT CASE WHEN OBJECT_ID(@n, N'U') IS NULL THEN 0 ELSE 1 END AS ok`, { n: `dbo.${name}` });
  return r.recordset[0]?.ok === 1;
}

export const sqlRepo: Repo = {
  mode: "sqlserver",

  chiNhanh: () =>
    wrap(async () => {
      const r = await query<ChiNhanh>(`
        SELECT MaCN AS maCN, TenCN AS tenCN, DiaChi AS diaChi, SDT AS sdt,
               CONVERT(varchar(5), GioMoCua, 108) AS gioMoCua,
               CONVERT(varchar(5), GioDongCua, 108) AS gioDongCua
        FROM dbo.CHI_NHANH ORDER BY MaCN`);
      return r.recordset;
    }),

  taoChiNhanh: (i) =>
    wrap(async () => {
      const r = await query<{ maCN: number }>(
        `INSERT dbo.CHI_NHANH(TenCN, DiaChi, SDT, GioMoCua, GioDongCua)
         VALUES (@ten, @diaChi, @sdt,
                 CASE WHEN @mo = '' THEN NULL ELSE CONVERT(time(0), @mo, 108) END,
                 CASE WHEN @dong = '' THEN NULL ELSE CONVERT(time(0), @dong, 108) END);
         SELECT CONVERT(int, SCOPE_IDENTITY()) AS maCN;`,
        { ten: i.tenCN, diaChi: i.diaChi ?? null, sdt: i.sdt ?? null, mo: i.gioMoCua ?? "", dong: i.gioDongCua ?? "" },
      );
      return { maCN: r.recordset[0].maCN };
    }),

  suaChiNhanh: (maCN, i) =>
    wrap(async () => {
      const r = await query<{ MaCN: number }>(
        `UPDATE dbo.CHI_NHANH
         SET TenCN = COALESCE(@ten, TenCN),
             DiaChi = CASE WHEN @coDiaChi = 1 THEN @diaChi ELSE DiaChi END,
             SDT = CASE WHEN @coSdt = 1 THEN @sdt ELSE SDT END,
             GioMoCua = CASE WHEN @coMo = 1 THEN CASE WHEN @mo = '' THEN NULL ELSE CONVERT(time(0), @mo, 108) END ELSE GioMoCua END,
             GioDongCua = CASE WHEN @coDong = 1 THEN CASE WHEN @dong = '' THEN NULL ELSE CONVERT(time(0), @dong, 108) END ELSE GioDongCua END
         WHERE MaCN = @maCN;
         SELECT MaCN FROM dbo.CHI_NHANH WHERE MaCN = @maCN;`,
        {
          maCN, ten: i.tenCN ?? null,
          coDiaChi: i.diaChi !== undefined ? 1 : 0, diaChi: i.diaChi ?? null,
          coSdt: i.sdt !== undefined ? 1 : 0, sdt: i.sdt ?? null,
          coMo: i.gioMoCua !== undefined ? 1 : 0, mo: i.gioMoCua ?? "",
          coDong: i.gioDongCua !== undefined ? 1 : 0, dong: i.gioDongCua ?? "",
        },
      );
      if (!r.recordset.length) throw new AppError("Không tìm thấy chi nhánh.", "notfound");
    }),

  xoaChiNhanh: (maCN) =>
    wrap(async () => {
      const r = await query<{ tonTai: number; soLienKet: number }>(
        `SELECT (SELECT COUNT(*) FROM dbo.CHI_NHANH WHERE MaCN=@maCN) AS tonTai,
                (
           (SELECT COUNT(*) FROM dbo.NHAN_VIEN WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.CN_DICH_VU WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.THIET_BI WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.TON_KHO WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.CHECK_IN WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.HOA_DON WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.LICH_HEN_PT WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.LICH_SU_CONG_TAC WHERE MaCN=@maCN) +
           (SELECT COUNT(*) FROM dbo.TH_DOANH_THU_NGAY WHERE MaCN=@maCN)
         ) AS soLienKet;`,
        { maCN },
      );
      if (r.recordset[0]?.tonTai === 0) throw new AppError("Không tìm thấy chi nhánh.", "notfound");
      if (r.recordset[0].soLienKet > 0) {
        throw new AppError("Không thể xóa chi nhánh đang có nhân viên, dữ liệu hoặc giao dịch liên kết.", "rule");
      }
      await query(`DELETE dbo.CHI_NHANH WHERE MaCN=@maCN;`, { maCN });
    }),

  dichVuChiNhanh: (maCN) =>
    wrap(async () => {
      const r = await query<DichVuChiNhanh>(
        `SELECT dv.MaDV AS maDV, dv.TenDV AS tenDV, dv.LoaiDV AS loaiDV,
                CAST(CASE WHEN x.MaCN IS NULL THEN 0 ELSE 1 END AS bit) AS coTaiChiNhanh
         FROM dbo.DICH_VU dv
         LEFT JOIN dbo.CN_DICH_VU x ON x.MaDV = dv.MaDV AND x.MaCN = @cn
         ORDER BY dv.LoaiDV, dv.TenDV`,
        { cn: maCN },
      );
      return r.recordset;
    }),

  datDichVuChiNhanh: (maCN, maDV, bat) =>
    wrap(async () => {
      const ex = await query(
        `SELECT (SELECT COUNT(*) FROM dbo.CHI_NHANH WHERE MaCN=@cn) AS a, (SELECT COUNT(*) FROM dbo.DICH_VU WHERE MaDV=@dv) AS b`,
        { cn: maCN, dv: maDV },
      );
      const row = ex.recordset[0] as { a: number; b: number };
      if (!row.a || !row.b) throw new AppError("Chi nhánh hoặc dịch vụ không tồn tại.", "notfound");
      if (bat) {
        await query(
          `IF NOT EXISTS (SELECT 1 FROM dbo.CN_DICH_VU WHERE MaCN=@cn AND MaDV=@dv)
             INSERT dbo.CN_DICH_VU(MaCN, MaDV) VALUES (@cn, @dv);`,
          { cn: maCN, dv: maDV },
        );
      } else {
        await query(`DELETE dbo.CN_DICH_VU WHERE MaCN=@cn AND MaDV=@dv;`, { cn: maCN, dv: maDV });
      }
    }),

  timHoiVien: (q) =>
    wrap(async () => {
      const id = /^\d+$/.test(q) ? Number(q) : null;
      const r = await query<HoiVien>(
        `SELECT TOP (15) hv.MaHV AS maHV, hv.HoTen AS hoTen, hv.SDT AS sdt, hv.Email AS email, hv.CCCD AS cccd,
                h.TenHang AS tenHang, CAST(hv.TongChiTieuNam AS float) AS tongChiTieuNam, hv.DiemLoyalty AS diemLoyalty
         FROM dbo.HOI_VIEN hv
         LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang
         WHERE (@id IS NOT NULL AND hv.MaHV = @id) OR hv.HoTen LIKE @like OR hv.SDT LIKE @like OR hv.CCCD LIKE @like
         ORDER BY hv.MaHV`,
        { id, like: like(q) },
      );
      return r.recordset;
    }),

  dsHoiVien: (q) =>
    wrap(async () => {
      const id = q && /^\d+$/.test(q) ? Number(q) : null;
      const r = await query<HoiVien>(
        `SELECT TOP (200) hv.MaHV AS maHV, hv.HoTen AS hoTen, hv.SDT AS sdt, hv.Email AS email, hv.CCCD AS cccd,
                h.TenHang AS tenHang, CAST(hv.TongChiTieuNam AS float) AS tongChiTieuNam, hv.DiemLoyalty AS diemLoyalty
         FROM dbo.HOI_VIEN hv LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang
         WHERE (@q IS NULL OR hv.HoTen LIKE @like OR hv.SDT LIKE @like OR hv.Email LIKE @like OR hv.CCCD LIKE @like OR hv.MaHV = @id)
         ORDER BY hv.MaHV`,
        { q: q?.trim() || null, like: q ? like(q) : null, id },
      );
      return r.recordset;
    }),

  taoHoiVien: (i) =>
    wrap(async () => {
      const r = await query<{ id: number }>(
        `INSERT dbo.HOI_VIEN(HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh)
         VALUES (@ten, @sdt, @email, @cccd, @gioiTinh, CASE WHEN @ngaySinh = '' THEN NULL ELSE CONVERT(date, @ngaySinh, 23) END);
         SELECT CONVERT(int, SCOPE_IDENTITY()) AS id;`,
        { ten: i.hoTen, sdt: i.sdt, email: i.email, cccd: i.cccd, gioiTinh: i.gioiTinh, ngaySinh: i.ngaySinh ?? "" },
      );
      return { maHV: r.recordset[0].id };
    }),

  suaHoiVien: (maHV, i) =>
    wrap(async () => {
      const sets: string[] = [];
      const p: Record<string, never | string | number | null> = { id: maHV };
      if (i.hoTen !== undefined) { sets.push("HoTen = @ten"); p.ten = i.hoTen; }
      if (i.sdt !== undefined) { sets.push("SDT = @sdt"); p.sdt = i.sdt; }
      if (i.email !== undefined) { sets.push("Email = @email"); p.email = i.email; }
      if (i.cccd !== undefined) { sets.push("CCCD = @cccd"); p.cccd = i.cccd; }
      if (i.gioiTinh !== undefined) { sets.push("GioiTinh = @gioiTinh"); p.gioiTinh = i.gioiTinh; }
      if (i.ngaySinh !== undefined) {
        sets.push("NgaySinh = CASE WHEN @ngaySinh = '' THEN NULL ELSE CONVERT(date, @ngaySinh, 23) END");
        p.ngaySinh = i.ngaySinh ?? "";
      }
      if (!sets.length) return;
      const r = await query<{ n: number }>(
        `UPDATE dbo.HOI_VIEN SET ${sets.join(", ")} WHERE MaHV = @id; SELECT @@ROWCOUNT AS n;`,
        p,
      );
      if (!r.recordset[0].n) throw new AppError("Không tìm thấy hội viên.", "notfound");
    }),

  xoaHoiVien: (maHV) =>
    wrap(async () => {
      const r = await query<{ n: number }>(
        `SELECT (SELECT COUNT(*) FROM dbo.HOA_DON WHERE MaHV=@id)+(SELECT COUNT(*) FROM dbo.CHECK_IN WHERE MaHV=@id)+(SELECT COUNT(*) FROM dbo.LICH_HEN_PT WHERE MaHV=@id)+(SELECT COUNT(*) FROM dbo.HOC_VIEN_GOI_TAP WHERE MaHV=@id) AS n;`,
        { id: maHV },
      );
      if (r.recordset[0].n > 0) throw new AppError("Không thể xóa hội viên đã có hóa đơn, check-in hoặc gói tập.", "rule");
      await query(`DELETE dbo.HOI_VIEN WHERE MaHV=@id;`, { id: maHV });
    }),

  hoSoHoiVien: (maHV) =>
    wrap(async () => {
      const hr = await query<{
        maHV: number; hoTen: string; sdt: string | null; email: string | null; cccd: string | null;
        gioiTinh: string | null; ngaySinh: string | null; ngayDangKy: string;
        maHang: number | null; tenHang: string | null; tongChiTieuNam: number; diemLoyalty: number; nguongHienTai: number;
      }>(
        `SELECT hv.MaHV AS maHV, hv.HoTen AS hoTen, hv.SDT AS sdt, hv.Email AS email, hv.CCCD AS cccd,
                hv.GioiTinh AS gioiTinh, CONVERT(varchar(10), hv.NgaySinh, 23) AS ngaySinh,
                CONVERT(varchar(10), hv.NgayDangKy, 23) AS ngayDangKy,
                hv.MaHang AS maHang, h.TenHang AS tenHang,
                CAST(hv.TongChiTieuNam AS float) AS tongChiTieuNam, hv.DiemLoyalty AS diemLoyalty,
                CAST(ISNULL(h.NguongChiTieuToiThieu, 0) AS float) AS nguongHienTai
         FROM dbo.HOI_VIEN hv
         LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang
         WHERE hv.MaHV = @hv`,
        { hv: maHV },
      );
      const profile = hr.recordset[0];
      if (!profile) return null;
      const next = await query<{ tenHang: string; nguong: number }>(
        `SELECT TOP (1) TenHang AS tenHang, CAST(NguongChiTieuToiThieu AS float) AS nguong
         FROM dbo.HANG_HOI_VIEN WHERE NguongChiTieuToiThieu > @ct ORDER BY NguongChiTieuToiThieu ASC`,
        { ct: money(profile.tongChiTieuNam) },
      );
      const ls = await query<{ maLS: number; thoiDiem: string; diemCong: number; maHD: number | null }>(
        `SELECT TOP (20) MaLS AS maLS, CONVERT(varchar(19), ThoiDiem, 120) AS thoiDiem, DiemCong AS diemCong, MaHD AS maHD
         FROM dbo.LICH_SU_DIEM WHERE MaHV = @hv ORDER BY ThoiDiem DESC, MaLS DESC`,
        { hv: maHV },
      );
      const ciRows = await query<CheckInRow>(
        `SELECT TOP (10) ci.MaCheckIn AS maCheckIn, ci.MaHV AS maHV, @tenHV AS tenHV,
                ci.MaCN AS maCN, cn.TenCN AS tenCN, ci.MaTB AS maTB, tb.TenTB AS tenTB,
                CONVERT(varchar(19), ci.ThoiGianVao, 120) AS thoiGianVao,
                CONVERT(varchar(19), ci.ThoiGianRa, 120) AS thoiGianRa
         FROM dbo.CHECK_IN ci
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = ci.MaCN
         JOIN dbo.THIET_BI tb ON tb.MaTB = ci.MaTB
         WHERE ci.MaHV = @hv
         ORDER BY ci.ThoiGianVao DESC`,
        { hv: maHV, tenHV: profile.hoTen },
      );
      const res: HoiVienProfile = {
        ...profile,
        hangTiepTheo: next.recordset[0]?.tenHang ?? null,
        nguongTiepTheo: next.recordset[0]?.nguong ?? null,
        lichSuDiem: ls.recordset,
        checkInGanDay: ciRows.recordset,
      };
      return res;
    }),

  goiPTHoiVien: (maHV, ngay) =>
    wrap(async () => {
      const r = await query<GoiPTHoiVien>(
        `DECLARE @d date = ${D("@ngay")};
         SELECT g.MaHVGoi AS maHVGoi, g.MaGoi AS maGoi, d.TenGoi AS tenGoi,
                CONVERT(varchar(10), g.NgayBatDau, 23) AS ngayBatDau,
                CONVERT(varchar(10), g.NgayHetHan, 23) AS ngayHetHan,
                g.SoBuoiPTConLai AS soBuoiPTConLai
         FROM dbo.HOC_VIEN_GOI_TAP g
         JOIN dbo.GOI_DICH_VU d ON d.MaGoi = g.MaGoi
         WHERE g.MaHV = @hv AND g.TrangThai = N'ConHieuLuc'
           AND g.NgayBatDau <= @d AND g.NgayHetHan >= @d AND g.SoBuoiPTConLai > 0
         ORDER BY g.NgayHetHan`,
        { hv: maHV, ngay },
      );
      return r.recordset;
    }),

  timPT: ({ maCN, ngay, q }) =>
    wrap(async () => {
      const id = q && /^\d+$/.test(q) ? Number(q) : null;
      const params = { cn: maCN ?? null, ngay: ngay ?? null, id, like: q ? like(q) : null };
      if (maCN && ngay) {
        const r = await query<PT>(
          `DECLARE @d date = ${D("@ngay")};
           SELECT TOP (60) nv.MaNV AS maPT, nv.HoTen AS hoTen, nv.SDT AS sdt, ct.MaCN AS maCN, cn.TenCN AS tenCN
           FROM dbo.LICH_SU_CONG_TAC ct
           JOIN dbo.NHAN_VIEN nv ON nv.MaNV = ct.MaNV
           JOIN dbo.CHI_NHANH cn ON cn.MaCN = ct.MaCN
           WHERE ct.MaCN = @cn AND ct.NgayBatDau <= @d AND (ct.NgayKetThuc IS NULL OR ct.NgayKetThuc >= @d)
             AND ct.ChucVu LIKE N'PT%' AND nv.ChucVu LIKE N'PT%' AND nv.TrangThai = N'Dang lam'
             AND (@like IS NULL OR nv.HoTen LIKE @like OR nv.MaNV = @id)
           ORDER BY nv.MaNV`,
          params,
        );
        return r.recordset;
      }
      const r = await query<PT>(
        `SELECT TOP (40) nv.MaNV AS maPT, nv.HoTen AS hoTen, nv.SDT AS sdt, nv.MaCN AS maCN, cn.TenCN AS tenCN
         FROM dbo.NHAN_VIEN nv
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = nv.MaCN
         WHERE nv.ChucVu LIKE N'PT%' AND nv.TrangThai = N'Dang lam'
           AND (@like IS NULL OR nv.HoTen LIKE @like OR nv.MaNV = @id)
         ORDER BY nv.MaNV`,
        params,
      );
      return r.recordset;
    }),

  lichTrongNgay: (maPT, maHV, ngay) =>
    wrap(async () => {
      const base = `
        SELECT lh.MaLH AS maLH, lh.MaPT AS maPT, lh.MaHV AS maHV, hv.HoTen AS tenHV, pt.HoTen AS tenPT,
               CONVERT(varchar(5), lh.GioBatDau, 108) AS gioBatDau,
               CONVERT(varchar(5), lh.GioKetThuc, 108) AS gioKetThuc, lh.TrangThai AS trangThai
        FROM dbo.LICH_HEN_PT lh
        JOIN dbo.HOI_VIEN hv ON hv.MaHV = lh.MaHV
        JOIN dbo.NHAN_VIEN pt ON pt.MaNV = lh.MaPT
        WHERE lh.NgayGio = ${D("@ngay")} AND lh.TrangThai IN (N'DaDat', N'DaHoanThanh')`;
      const a = await query<KhungGio>(base + ` AND lh.MaPT = @pt ORDER BY lh.GioBatDau`, { ngay, pt: maPT });
      const b = maHV
        ? await query<KhungGio>(base + ` AND lh.MaHV = @hv ORDER BY lh.GioBatDau`, { ngay, hv: maHV })
        : { recordset: [] as KhungGio[] };
      return { pt: a.recordset, hoiVien: b.recordset };
    }),

  datLich: (i) =>
    wrap(async () => {
      const r = await query<{ MaLH: number }>(
        `DECLARE @d date = ${D("@ngay")},
                 @s time(0) = CONVERT(time(0), @gs),
                 @e time(0) = CONVERT(time(0), @ge);
         EXEC dbo.sp_DatLichHenPT @MaPT = @pt, @MaHV = @hv, @MaCN = @cn,
              @NgayGio = @d, @GioBatDau = @s, @GioKetThuc = @e;`,
        { pt: i.maPT, hv: i.maHV, cn: i.maCN, ngay: i.ngay, gs: i.gioBatDau, ge: i.gioKetThuc },
      );
      const maLH = r.recordset?.[0]?.MaLH;
      if (!maLH) throw new AppError("Không nhận được mã lịch hẹn từ sp_DatLichHenPT.", "server");
      return { maLH };
    }),

  lichSu: (f: LichSuFilter) =>
    wrap(async () => {
      const hasRating = await tableExists("DANH_GIA_PT");
      const where: string[] = ["1 = 1"];
      const p: Record<string, string | number | null> = {};
      if (f.maHV) { where.push("lh.MaHV = @hv"); p.hv = f.maHV; }
      if (f.maPT) { where.push("lh.MaPT = @pt"); p.pt = f.maPT; }
      if (f.maCN) { where.push("lh.MaCN = @cn"); p.cn = f.maCN; }
      if (f.trangThai) { where.push("lh.TrangThai = @tt"); p.tt = f.trangThai; }
      if (f.tu) { where.push(`lh.NgayGio >= ${D("@tu")}`); p.tu = f.tu; }
      if (f.den) { where.push(`lh.NgayGio <= ${D("@den")}`); p.den = f.den; }
      const W = where.join(" AND ");

      const tong = await query<{ total: number; daDat: number; daHoanThanh: number; daHuy: number }>(
        `SELECT COUNT(*) AS total,
                ISNULL(SUM(CASE WHEN lh.TrangThai = N'DaDat' THEN 1 ELSE 0 END), 0) AS daDat,
                ISNULL(SUM(CASE WHEN lh.TrangThai = N'DaHoanThanh' THEN 1 ELSE 0 END), 0) AS daHoanThanh,
                ISNULL(SUM(CASE WHEN lh.TrangThai = N'DaHuy' THEN 1 ELSE 0 END), 0) AS daHuy
         FROM dbo.LICH_HEN_PT lh WHERE ${W}`,
        p,
      );
      const t = tong.recordset[0];
      const ratingCols = hasRating
        ? `, CAST(CASE WHEN dg.MaLH IS NOT NULL THEN 1 ELSE 0 END AS bit) AS daDanhGia, dg.SoSao AS soSao`
        : `, CAST(0 AS bit) AS daDanhGia, CAST(NULL AS int) AS soSao`;
      const ratingJoin = hasRating ? `LEFT JOIN dbo.DANH_GIA_PT dg ON dg.MaLH = lh.MaLH` : "";
      const rows = await query<LichHen>(
        `SELECT lh.MaLH AS maLH, lh.MaPT AS maPT, pt.HoTen AS tenPT, lh.MaHV AS maHV, hv.HoTen AS tenHV,
                lh.MaCN AS maCN, cn.TenCN AS tenCN,
                CONVERT(varchar(10), lh.NgayGio, 23) AS ngay,
                CONVERT(varchar(5), lh.GioBatDau, 108) AS gioBatDau,
                CONVERT(varchar(5), lh.GioKetThuc, 108) AS gioKetThuc,
                lh.TrangThai AS trangThai,
                CAST(CASE WHEN lh.TrangThai = N'DaDat' AND ${START_AT("lh")} > SYSDATETIME() THEN 1 ELSE 0 END AS bit) AS coTheHuy,
                CAST(CASE WHEN lh.TrangThai = N'DaDat' THEN 1 ELSE 0 END AS bit) AS coTheHoanThanh
                ${ratingCols}
         FROM dbo.LICH_HEN_PT lh
         JOIN dbo.NHAN_VIEN pt ON pt.MaNV = lh.MaPT
         JOIN dbo.HOI_VIEN hv ON hv.MaHV = lh.MaHV
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = lh.MaCN
         ${ratingJoin}
         WHERE ${W}
         ORDER BY lh.NgayGio DESC, lh.GioBatDau DESC, lh.MaLH DESC
         OFFSET @off ROWS FETCH NEXT @ps ROWS ONLY`,
        { ...p, off: (f.page - 1) * f.pageSize, ps: f.pageSize },
      );
      return {
        rows: rows.recordset,
        total: t.total,
        page: f.page,
        pageSize: f.pageSize,
        tong: { daDat: t.daDat, daHoanThanh: t.daHoanThanh, daHuy: t.daHuy },
      };
    }),

  huyLich: (maLH, maHV, maCN) =>
    wrap(async () => {
      const r = await query<{ n: number }>(
        `DECLARE @t TABLE (MaLH int);
         UPDATE lh SET TrangThai = N'DaHuy'
         OUTPUT inserted.MaLH INTO @t
         FROM dbo.LICH_HEN_PT lh
         WHERE lh.MaLH = @id AND lh.TrangThai = N'DaDat' AND ${START_AT("lh")} > SYSDATETIME()
           AND (@hv IS NULL OR lh.MaHV = @hv)
           AND (@cn IS NULL OR lh.MaCN = @cn);
         SELECT COUNT(*) AS n FROM @t;`,
        { id: maLH, hv: maHV ?? null, cn: maCN ?? null },
      );
      if (r.recordset[0].n > 0) return;
      const cur = await query<{ TrangThai: string }>(
        `SELECT TrangThai FROM dbo.LICH_HEN_PT WHERE MaLH = @id AND (@hv IS NULL OR MaHV = @hv) AND (@cn IS NULL OR MaCN = @cn)`,
        { id: maLH, hv: maHV ?? null, cn: maCN ?? null },
      );
      if (!cur.recordset.length) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
      if (cur.recordset[0].TrangThai !== "DaDat") throw new AppError("Chỉ có thể hủy lịch ở trạng thái “Đã đặt”.", "rule");
      throw new AppError("Lịch hẹn đã đến giờ hoặc đã qua, không thể hủy.", "rule");
    }),

  hoanThanhLich: (maLH, actor) =>
    wrap(async () => {
      const r = await query<{ n: number }>(
        `DECLARE @t TABLE (MaLH int);
         UPDATE lh SET TrangThai = N'DaHoanThanh'
         OUTPUT inserted.MaLH INTO @t
         FROM dbo.LICH_HEN_PT lh
         WHERE lh.MaLH = @id AND lh.TrangThai = N'DaDat'
           AND (@pt IS NULL OR lh.MaPT = @pt)
           AND (@cn IS NULL OR lh.MaCN = @cn);
         SELECT COUNT(*) AS n FROM @t;`,
        { id: maLH, pt: actor.maPT ?? null, cn: actor.maCN ?? null },
      );
      if (r.recordset[0].n === 0) throw new AppError("Không tìm thấy lịch hẹn ở trạng thái “Đã đặt” để hoàn thành.", "rule");
    }),

  danhGiaLich: (maLH, maHV, soSao, nhanXet) =>
    wrap(async () => {
      if (!(await tableExists("DANH_GIA_PT"))) {
        throw new AppError("Chưa chạy script data/03_NangCap_VaiTro_DoiSoat.sql để tạo bảng DANH_GIA_PT.", "rule");
      }
      const lh = await query<{ MaPT: number; TrangThai: string }>(
        `SELECT MaPT, TrangThai FROM dbo.LICH_HEN_PT WHERE MaLH = @lh AND MaHV = @hv`,
        { lh: maLH, hv: maHV },
      );
      if (!lh.recordset.length) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
      if (lh.recordset[0].TrangThai !== "DaHoanThanh") throw new AppError("Chỉ có thể đánh giá buổi tập đã hoàn thành.", "rule");
      await query(
        `IF EXISTS (SELECT 1 FROM dbo.DANH_GIA_PT WHERE MaLH = @lh)
           UPDATE dbo.DANH_GIA_PT SET SoSao = @sao, NhanXet = @nx, NgayDanhGia = SYSDATETIME() WHERE MaLH = @lh;
         ELSE
           INSERT dbo.DANH_GIA_PT(MaLH, MaHV, MaPT, SoSao, NhanXet) VALUES (@lh, @hv, @pt, @sao, @nx);`,
        { lh: maLH, hv: maHV, pt: lh.recordset[0].MaPT, sao: soSao, nx: nhanXet ?? null },
      );
    }),

  // --- Vấn đề 1 & 3: Check-in / Check-out ---
  thietBiChiNhanh: (maCN) =>
    wrap(async () => {
      const r = await query<ThietBi>(
        `SELECT tb.MaTB AS maTB, tb.MaCN AS maCN, cn.TenCN AS tenCN, tb.TenTB AS tenTB, tb.LoaiTB AS loaiTB
         FROM dbo.THIET_BI tb JOIN dbo.CHI_NHANH cn ON cn.MaCN = tb.MaCN
         WHERE tb.MaCN = @cn ORDER BY tb.MaTB`,
        { cn: maCN },
      );
      return r.recordset;
    }),

  checkIn: (maHV, maTB) =>
    wrap(async () => {
      const t0 = performance.now();
      const r = await query<{ MaCheckIn: number; MaCN: number; ThoiGianVao: string }>(
        `EXEC dbo.sp_CheckIn_HoiVien @MaHV = @hv, @MaTB = @tb;`,
        { hv: maHV, tb: maTB },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const row = r.recordset[0];
      const meta = await query<{ tenCN: string; tenHV: string }>(
        `SELECT (SELECT TenCN FROM dbo.CHI_NHANH WHERE MaCN = @cn) AS tenCN,
                (SELECT HoTen FROM dbo.HOI_VIEN WHERE MaHV = @hv) AS tenHV`,
        { cn: row.MaCN, hv: maHV },
      );
      return {
        maCheckIn: row.MaCheckIn,
        maCN: row.MaCN,
        tenCN: meta.recordset[0]?.tenCN ?? `CN #${row.MaCN}`,
        maHV,
        tenHV: meta.recordset[0]?.tenHV ?? `HV #${maHV}`,
        thoiGianVao: String(row.ThoiGianVao).replace("T", " ").slice(0, 19),
        elapsedMs,
        goiHopLe: null,
      };
    }),

  checkOut: (maHV) =>
    wrap(async () => {
      const r = await query<{ MaCheckIn: number; ThoiGianRa: string }>(
        `EXEC dbo.sp_CheckOut_HoiVien @MaHV = @hv;`,
        { hv: maHV },
      );
      const row = r.recordset[0];
      return { maCheckIn: row.MaCheckIn, thoiGianRa: String(row.ThoiGianRa).replace("T", " ").slice(0, 19) };
    }),

  baoCaoCheckIn: (maCN, ngay, gio) =>
    wrap(async () => {
      const t0 = performance.now();
      // SARGable nua mo [Tu, Den) tren ThoiGianVao de SQL Server loai bo partition khong lien quan (Van de 3)
      const tu = `${ngay}T00:00:00`;
      const den = `${addDays(ngay, 1)}T00:00:00`;
      const byHour = await query<CheckInTheoGio>(
        `SELECT DATEPART(HOUR, ci.ThoiGianVao) AS gio,
                COUNT_BIG(*) AS soLuot,
                COUNT(DISTINCT ci.MaHV) AS soHoiVien
         FROM dbo.CHECK_IN ci
         WHERE ci.MaCN = @cn AND ci.ThoiGianVao >= @tu AND ci.ThoiGianVao < @den
         GROUP BY DATEPART(HOUR, ci.ThoiGianVao)
         ORDER BY gio`,
        { cn: maCN, tu, den },
      );
      const stat = await query<{ tongLuot: number; dangTrongPhong: number }>(
        `SELECT COUNT(*) AS tongLuot,
                ISNULL(SUM(CASE WHEN ci.ThoiGianRa IS NULL THEN 1 ELSE 0 END), 0) AS dangTrongPhong
         FROM dbo.CHECK_IN ci
         WHERE ci.MaCN = @cn AND ci.ThoiGianVao >= @tu AND ci.ThoiGianVao < @den`,
        { cn: maCN, tu, den },
      );
      const rowTu = gio !== undefined ? `${ngay}T${String(gio).padStart(2, "0")}:00:00` : tu;
      const rowDen = gio !== undefined ? (gio === 23 ? den : `${ngay}T${String(gio + 1).padStart(2, "0")}:00:00`) : den;
      const rows = await query<CheckInRow>(
        `SELECT TOP (100) ci.MaCheckIn AS maCheckIn, ci.MaHV AS maHV, hv.HoTen AS tenHV,
                ci.MaCN AS maCN, cn.TenCN AS tenCN, ci.MaTB AS maTB, tb.TenTB AS tenTB,
                CONVERT(varchar(19), ci.ThoiGianVao, 120) AS thoiGianVao,
                CONVERT(varchar(19), ci.ThoiGianRa, 120) AS thoiGianRa
         FROM dbo.CHECK_IN ci
         JOIN dbo.HOI_VIEN hv ON hv.MaHV = ci.MaHV
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = ci.MaCN
         JOIN dbo.THIET_BI tb ON tb.MaTB = ci.MaTB
         WHERE ci.MaCN = @cn AND ci.ThoiGianVao >= @rtu AND ci.ThoiGianVao < @rden
         ORDER BY ci.ThoiGianVao DESC`,
        { cn: maCN, rtu: rowTu, rden: rowDen },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const hourMap = new Map(byHour.recordset.map((r) => [r.gio, r]));
      const theoGio: CheckInTheoGio[] = [];
      for (let h = 5; h <= 22; h++) theoGio.push(hourMap.get(h) ?? { gio: h, soLuot: 0, soHoiVien: 0 });
      return {
        ngay, maCN,
        tongLuot: stat.recordset[0]?.tongLuot ?? 0,
        dangTrongPhong: stat.recordset[0]?.dangTrongPhong ?? 0,
        elapsedMs, theoGio, rows: rows.recordset,
      } as CheckInBaoCao;
    }),

  // --- Cấp Chi nhánh: Doanh thu, bán chạy, tồn kho, hiệu suất PT ---
  doanhThuChiNhanh: ({ maCN, ky, ngay, doiSoat }) =>
    wrap(async () => {
      const { tu, den } = periodRange(ky, ngay);
      const t0 = performance.now();
      const rows = await query<{ ngay: string; soHoaDon: number; doanhThu: number }>(
        `SELECT CONVERT(varchar(10), Ngay, 23) AS ngay, SoHoaDon AS soHoaDon, CAST(DoanhThu AS float) AS doanhThu
         FROM dbo.TH_DOANH_THU_NGAY
         WHERE MaCN = @cn AND Ngay >= ${D("@tu")} AND Ngay <= ${D("@den")}
         ORDER BY Ngay`,
        { cn: maCN, tu, den },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const tongDoanhThu = rows.recordset.reduce((s, r) => s + r.doanhThu, 0);
      const tongHoaDon = rows.recordset.reduce((s, r) => s + r.soHoaDon, 0);
      const buckets = new Map<string, { soHoaDon: number; doanhThu: number }>();
      for (const r of rows.recordset) {
        const label = ky === "nam" || ky === "quy" ? `T${Number(r.ngay.slice(5, 7))}` : `${r.ngay.slice(8, 10)}/${r.ngay.slice(5, 7)}`;
        const b = buckets.get(label) ?? { soHoaDon: 0, doanhThu: 0 };
        b.soHoaDon += r.soHoaDon; b.doanhThu += r.doanhThu;
        buckets.set(label, b);
      }
      let ds = null;
      if (doiSoat) {
        const t1 = performance.now();
        const raw = await query<{ soHD: number; tong: number }>(
          `SELECT COUNT(*) AS soHD, CAST(ISNULL(SUM(TongTien), 0) AS float) AS tong
           FROM dbo.HOA_DON
           WHERE MaCN = @cn AND NgayLap >= @rtu AND NgayLap < @rden`,
          { cn: maCN, rtu: `${tu}T00:00:00`, rden: `${addDays(den, 1)}T00:00:00` },
        );
        const rawMs = Number((performance.now() - t1).toFixed(2));
        const r = raw.recordset[0];
        ds = { tongHoaDon: r.soHD, tongDoanhThu: r.tong, elapsedMs: rawMs, khop: r.soHD === tongHoaDon && Math.abs(r.tong - tongDoanhThu) < 0.01 };
      }
      return {
        ky, maCN, tu, den, tongDoanhThu, tongHoaDon, nguon: "TH_DOANH_THU_NGAY", elapsedMs, doiSoatHoaDon: ds,
        series: Array.from(buckets.entries()).map(([nhan, v]) => ({ nhan, ...v })),
      };
    }),

  banChayChiNhanh: ({ maCN, tu, den }) =>
    wrap(async () => {
      const rtu = `${tu}T00:00:00`;
      const rden = `${addDays(den, 1)}T00:00:00`;
      const goi = await query<{ ma: number; ten: string; loai: string | null; soLuong: number; doanhThu: number }>(
        `SELECT g.MaGoi AS ma, g.TenGoi AS ten, g.LoaiGoi AS loai,
                SUM(ct.SoLuong) AS soLuong, CAST(SUM(ct.TongTien) AS float) AS doanhThu
         FROM dbo.HOA_DON hd
         JOIN dbo.CHI_TIET_HOA_DON ct ON ct.MaHD = hd.MaHD
         JOIN dbo.GOI_DICH_VU g ON g.MaGoi = ct.MaGoi
         WHERE hd.MaCN = @cn AND hd.NgayLap >= @tu AND hd.NgayLap < @den
         GROUP BY g.MaGoi, g.TenGoi, g.LoaiGoi
         ORDER BY doanhThu DESC`,
        { cn: maCN, tu: rtu, den: rden },
      );
      const hasSp = await tableExists("CHI_TIET_HOA_DON_SP");
      let sanPham: { ma: number; ten: string; loai: string | null; soLuong: number; doanhThu: number }[] = [];
      if (hasSp) {
        const spRes = await query<{ ma: number; ten: string; loai: string | null; soLuong: number; doanhThu: number }>(
          `SELECT sp.MaSP AS ma, sp.TenSP AS ten, sp.Loai AS loai,
                  SUM(ct.SoLuong) AS soLuong, CAST(SUM(ct.TongTien) AS float) AS doanhThu
           FROM dbo.HOA_DON hd
           JOIN dbo.CHI_TIET_HOA_DON_SP ct ON ct.MaHD = hd.MaHD
           JOIN dbo.SAN_PHAM sp ON sp.MaSP = ct.MaSP
           WHERE hd.MaCN = @cn AND hd.NgayLap >= @tu AND hd.NgayLap < @den
           GROUP BY sp.MaSP, sp.TenSP, sp.Loai
           ORDER BY doanhThu DESC`,
          { cn: maCN, tu: rtu, den: rden },
        );
        sanPham = spRes.recordset;
      }
      return { maCN, tu, den, goi: goi.recordset, sanPham, hoTroSanPhamHoaDon: hasSp };
    }),

  tonKhoChiNhanh: ({ maCN, loai, sapHet, q }) =>
    wrap(async () => {
      const r = await query<TonKhoRow>(
        `SELECT sp.MaSP AS maSP, sp.TenSP AS tenSP, sp.Loai AS loai,
                CAST(sp.GiaBan AS float) AS giaBan, sp.MucTonToiThieu AS mucTonToiThieu,
                tk.MaCN AS maCN, tk.SoLuongTon AS soLuongTon,
                CAST(CASE WHEN tk.SoLuongTon <= sp.MucTonToiThieu THEN 1 ELSE 0 END AS bit) AS sapHet
         FROM dbo.TON_KHO tk
         JOIN dbo.SAN_PHAM sp ON sp.MaSP = tk.MaSP
         WHERE tk.MaCN = @cn
           AND (@loai IS NULL OR sp.Loai = @loai)
           AND (@like IS NULL OR sp.TenSP LIKE @like)
           AND (@sapHet = 0 OR tk.SoLuongTon <= sp.MucTonToiThieu)
         ORDER BY CASE WHEN tk.SoLuongTon <= sp.MucTonToiThieu THEN 0 ELSE 1 END, tk.SoLuongTon ASC, sp.MaSP`,
        { cn: maCN, loai: loai ?? null, like: q ? like(q) : null, sapHet: sapHet ? 1 : 0 },
      );
      return r.recordset;
    }),

  dsSanPham: (q) =>
    wrap(async () => {
      const r = await query<TonKhoRow>(
        `SELECT TOP (200) sp.MaSP AS maSP, sp.TenSP AS tenSP, sp.Loai AS loai,
                CAST(sp.GiaBan AS float) AS giaBan, sp.MucTonToiThieu AS mucTonToiThieu,
                0 AS maCN, 0 AS soLuongTon, CAST(0 AS bit) AS sapHet
         FROM dbo.SAN_PHAM sp
         WHERE (@q IS NULL OR sp.TenSP LIKE @like OR sp.Loai LIKE @like)
         ORDER BY sp.MaSP`,
        { q: q?.trim() || null, like: q ? like(q) : null },
      );
      return r.recordset;
    }),

  taoSanPham: (i) =>
    wrap(async () => {
      const r = await query<{ id: number }>(
        `INSERT dbo.SAN_PHAM(TenSP, Loai, GiaBan, MucTonToiThieu)
         VALUES (@ten, @loai, @gia, @ton);
         SELECT CONVERT(int, SCOPE_IDENTITY()) AS id;`,
        { ten: i.tenSP, loai: i.loai, gia: money(i.giaBan), ton: i.mucTonToiThieu },
      );
      return { maSP: r.recordset[0].id };
    }),

  suaSanPham: (maSP, i) =>
    wrap(async () => {
      const sets: string[] = [];
      const p: Record<string, never | string | number | null | ReturnType<typeof money>> = { id: maSP };
      if (i.tenSP !== undefined) { sets.push("TenSP = @ten"); p.ten = i.tenSP; }
      if (i.loai !== undefined) { sets.push("Loai = @loai"); p.loai = i.loai; }
      if (i.giaBan !== undefined) { sets.push("GiaBan = @gia"); p.gia = money(i.giaBan); }
      if (i.mucTonToiThieu !== undefined) { sets.push("MucTonToiThieu = @ton"); p.ton = i.mucTonToiThieu; }
      if (!sets.length) return;
      const r = await query<{ n: number }>(
        `UPDATE dbo.SAN_PHAM SET ${sets.join(", ")} WHERE MaSP = @id; SELECT @@ROWCOUNT AS n;`,
        p,
      );
      if (!r.recordset[0].n) throw new AppError("Không tìm thấy sản phẩm.", "notfound");
    }),

  xoaSanPham: (maSP) =>
    wrap(async () => {
      const r = await query<{ n: number }>(
        `SELECT (SELECT COUNT(*) FROM dbo.TON_KHO WHERE MaSP=@id)+(SELECT COUNT(*) FROM dbo.CHI_TIET_HOA_DON_SP WHERE MaSP=@id) AS n;`,
        { id: maSP },
      );
      if (r.recordset[0].n > 0) throw new AppError("Không thể xóa sản phẩm đang có tồn kho hoặc hóa đơn.", "rule");
      await query(`DELETE dbo.SAN_PHAM WHERE MaSP=@id;`, { id: maSP });
    }),

  dieuChinhTonKho: (maSP, maCN, soLuongThayDoi) =>
    wrap(async () => {
      await query(`EXEC dbo.sp_DieuChinhTonKho @MaSP = @sp, @MaCN = @cn, @SoLuongThayDoi = @delta;`, {
        sp: maSP, cn: maCN, delta: soLuongThayDoi,
      });
      const r = await query<TonKhoRow>(
        `SELECT sp.MaSP AS maSP, sp.TenSP AS tenSP, sp.Loai AS loai,
                CAST(sp.GiaBan AS float) AS giaBan, sp.MucTonToiThieu AS mucTonToiThieu,
                tk.MaCN AS maCN, tk.SoLuongTon AS soLuongTon,
                CAST(CASE WHEN tk.SoLuongTon <= sp.MucTonToiThieu THEN 1 ELSE 0 END AS bit) AS sapHet
         FROM dbo.TON_KHO tk JOIN dbo.SAN_PHAM sp ON sp.MaSP = tk.MaSP
         WHERE tk.MaSP = @sp AND tk.MaCN = @cn`,
        { sp: maSP, cn: maCN },
      );
      return r.recordset[0];
    }),

  hieuSuatPTChiNhanh: ({ maCN, thang, nam }) =>
    wrap(async () => {
      const hasRating = await tableExists("DANH_GIA_PT");
      const pad = (x: number) => String(x).padStart(2, "0");
      const dau = `${nam}-${pad(thang)}-01`;
      const last = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
      const cuoi = `${nam}-${pad(thang)}-${pad(last)}`;
      const dgSql = hasRating
        ? `OUTER APPLY (SELECT AVG(CAST(SoSao AS float)) AS avgSao, COUNT(*) AS cntSao FROM dbo.DANH_GIA_PT d WHERE d.MaPT = nv.MaNV) dg`
        : `OUTER APPLY (SELECT CAST(NULL AS float) AS avgSao, 0 AS cntSao) dg`;
      const r = await query<HieuSuatPTRow>(
        `SELECT TOP (100) nv.MaNV AS maPT, nv.HoTen AS hoTen, nv.SDT AS sdt,
                ISNULL(lh.ht, 0) AS soBuoiHoanThanh,
                ISNULL(lh.dd, 0) AS soBuoiDaDat,
                ISNULL(lh.hu, 0) AS soBuoiHuy,
                CAST(ISNULL(hh.tongHH, 0) AS float) AS tongHoaHong,
                CASE WHEN dg.avgSao IS NULL THEN NULL ELSE ROUND(dg.avgSao, 1) END AS diemDanhGia,
                dg.cntSao AS soLuotDanhGia
         FROM dbo.NHAN_VIEN nv
         OUTER APPLY (
           SELECT SUM(CASE WHEN x.TrangThai = N'DaHoanThanh' THEN 1 ELSE 0 END) AS ht,
                  SUM(CASE WHEN x.TrangThai = N'DaDat' THEN 1 ELSE 0 END) AS dd,
                  SUM(CASE WHEN x.TrangThai = N'DaHuy' THEN 1 ELSE 0 END) AS hu
           FROM dbo.LICH_HEN_PT x
           CROSS APPLY dbo.fn_ChiNhanhTaiThoiDiem(x.MaPT, x.NgayGio) ct
           WHERE x.MaPT = nv.MaNV AND ct.MaCN = @cn AND x.NgayGio >= ${D("@dau")} AND x.NgayGio <= ${D("@cuoi")}
         ) lh
         OUTER APPLY (
           SELECT SUM(ThanhTien) AS tongHH FROM dbo.CHI_TIET_HOA_HONG c
           WHERE c.MaNV = nv.MaNV AND c.MaCN = @cn AND c.Thang = @thang AND c.Nam = @nam
         ) hh
         ${dgSql}
         WHERE nv.ChucVu LIKE N'PT%'
           AND EXISTS (
             SELECT 1 FROM dbo.LICH_SU_CONG_TAC ct
             WHERE ct.MaNV = nv.MaNV AND ct.MaCN = @cn AND ct.NgayBatDau <= ${D("@cuoi")}
               AND (ct.NgayKetThuc IS NULL OR ct.NgayKetThuc >= ${D("@dau")})
           )
         ORDER BY ISNULL(lh.ht, 0) DESC, nv.MaNV`,
        { cn: maCN, thang, nam, dau, cuoi },
      );
      return r.recordset;
    }),

  sapHetHan: ({ ngay, soNgay, maCN }) =>
    wrap(async () => {
      const t0 = performance.now();
      const r = await query<SapHetHanRow>(
        `DECLARE @d date = ${D("@ngay")};
         DECLARE @e date = DATEADD(DAY, @n, @d);
         SELECT TOP (2000)
                g.MaHVGoi AS maHVGoi, g.MaHV AS maHV, hv.HoTen AS hoTen, hv.SDT AS sdt, hv.Email AS email,
                h.TenHang AS tenHang, g.MaGoi AS maGoi, d.TenGoi AS tenGoi, d.LoaiGoi AS loaiGoi,
                CONVERT(varchar(10), g.NgayBatDau, 23) AS ngayBatDau,
                CONVERT(varchar(10), g.NgayHetHan, 23) AS ngayHetHan,
                DATEDIFF(DAY, @d, g.NgayHetHan) AS conLaiNgay,
                g.SoBuoiPTConLai AS soBuoiPTConLai,
                CAST(CASE WHEN EXISTS (
                       SELECT 1 FROM dbo.HOC_VIEN_GOI_TAP g2
                       WHERE g2.MaHV = g.MaHV AND g2.TrangThai = N'ConHieuLuc'
                         AND g2.MaHVGoi <> g.MaHVGoi AND g2.NgayHetHan > g.NgayHetHan
                     ) THEN 1 ELSE 0 END AS bit) AS daGiaHan
         FROM dbo.HOC_VIEN_GOI_TAP g
         JOIN dbo.HOI_VIEN hv ON hv.MaHV = g.MaHV
         JOIN dbo.GOI_DICH_VU d ON d.MaGoi = g.MaGoi
         LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang
         WHERE g.TrangThai = N'ConHieuLuc' AND g.NgayHetHan >= @d AND g.NgayHetHan <= @e
           AND (@cn IS NULL OR EXISTS (SELECT 1 FROM dbo.HOA_DON hd WHERE hd.MaHV = g.MaHV AND hd.MaCN = @cn))
         ORDER BY g.NgayHetHan, hv.HoTen`,
        { ngay, n: soNgay, cn: maCN ?? null },
      );
      return { ngayThamChieu: ngay, soNgay, elapsedMs: Number((performance.now() - t0).toFixed(2)), rows: r.recordset };
    }),

  lauNgayChuaQuayLai: ({ ngay, soNgay, maCN }) =>
    wrap(async () => {
      const r = await query<KhongQuayLaiRow>(
        `DECLARE @moc date = ${D("@ngay")};
         DECLARE @cut datetime2(0) = DATEADD(DAY, -@n, CAST(@moc AS datetime2(0)));
         SELECT TOP (200) hv.MaHV AS maHV, hv.HoTen AS hoTen, hv.SDT AS sdt, hv.Email AS email,
                h.TenHang AS tenHang,
                CONVERT(varchar(10), lastCi.ThoiGianVao, 23) AS lanCheckInCuoi,
                CASE WHEN lastCi.ThoiGianVao IS NULL THEN NULL ELSE DATEDIFF(DAY, CONVERT(date, lastCi.ThoiGianVao), @moc) END AS soNgayVang,
                cn.TenCN AS tenCNGanNhat
         FROM dbo.HOI_VIEN hv
         LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang
         OUTER APPLY (
           SELECT TOP (1) ci.ThoiGianVao, ci.MaCN
           FROM dbo.CHECK_IN ci WHERE ci.MaHV = hv.MaHV ORDER BY ci.ThoiGianVao DESC
         ) lastCi
         LEFT JOIN dbo.CHI_NHANH cn ON cn.MaCN = lastCi.MaCN
         WHERE (lastCi.ThoiGianVao IS NULL OR lastCi.ThoiGianVao <= @cut)
           AND (@cn IS NULL OR lastCi.MaCN = @cn OR EXISTS (SELECT 1 FROM dbo.HOA_DON hd WHERE hd.MaHV = hv.MaHV AND hd.MaCN = @cn))
         ORDER BY CASE WHEN lastCi.ThoiGianVao IS NULL THEN 99999 ELSE DATEDIFF(DAY, CONVERT(date, lastCi.ThoiGianVao), @moc) END DESC`,
        { ngay, n: soNgay, cn: maCN ?? null },
      );
      return r.recordset;
    }),

  // --- Vấn đề 4: Thanh toán, Top 6 tháng, Phân bổ hạng & Đối soát đêm ---
  thanhToanGoiTap: (i) =>
    wrap(async () => {
      const t0 = performance.now();
      const r = await query<{ MaHD: number; MaHVGoi: number; TongTien: number; DiemCong: number; TenHangMoi?: string }>(
        `EXEC dbo.sp_ThanhToanGoiTap @MaHV = @hv, @MaNV = @nv, @MaCN = @cn, @MaGoi = @goi, @HinhThucThanhToan = @ht, @GiamGia = @gg;`,
        { hv: i.maHV, nv: i.maNV, cn: i.maCN, goi: i.maGoi, ht: i.hinhThucThanhToan, gg: money(i.giamGia) },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const row = r.recordset[0];
      return {
        maHD: row.MaHD, maHVGoi: row.MaHVGoi, tongTien: Number(row.TongTien),
        diemCong: row.DiemCong, tenHangMoi: row.TenHangMoi ?? null, elapsedMs,
        thongBao: "Thanh toán gói tập thành công qua sp_ThanhToanGoiTap.",
      };
    }),

  banSanPham: (i) =>
    wrap(async () => {
      if (!(await tableExists("CHI_TIET_HOA_DON_SP"))) {
        throw new AppError("Chưa chạy script data/03_NangCap_VaiTro_DoiSoat.sql để hỗ trợ bán sản phẩm bán lẻ.", "rule");
      }
      const t0 = performance.now();
      const r = await query<{ MaHD: number; TongTien: number; DiemCong: number }>(
        `EXEC dbo.sp_BanSanPham @MaHV = @hv, @MaNV = @nv, @MaCN = @cn, @MaSP = @sp, @SoLuong = @sl, @HinhThucThanhToan = @ht, @GiamGia = @gg;`,
        { hv: i.maHV, nv: i.maNV, cn: i.maCN, sp: i.maSP, sl: i.soLuong, ht: i.hinhThucThanhToan, gg: money(i.giamGia) },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const row = r.recordset[0];
      return {
        maHD: row.MaHD, tongTien: Number(row.TongTien), diemCong: row.DiemCong,
        tenHangMoi: null, elapsedMs, thongBao: "Bán sản phẩm thành công qua sp_BanSanPham.",
      };
    }),

  hoaDonGanDay: ({ maCN, limit = 25 }) =>
    wrap(async () => {
      const r = await query<HoaDonGanDay>(
        `SELECT TOP (@lim) hd.MaHD AS maHD, CONVERT(varchar(19), hd.NgayLap, 120) AS ngayLap,
                hd.MaHV AS maHV, hv.HoTen AS tenHV, hd.MaNV AS maNV, nv.HoTen AS tenNV,
                hd.MaCN AS maCN, cn.TenCN AS tenCN, CAST(hd.TongTien AS float) AS tongTien,
                hd.HinhThucThanhToan AS hinhThucThanhToan,
                COALESCE(
                  (SELECT TOP (1) g.TenGoi FROM dbo.CHI_TIET_HOA_DON ct JOIN dbo.GOI_DICH_VU g ON g.MaGoi = ct.MaGoi WHERE ct.MaHD = hd.MaHD),
                  (SELECT TOP (1) sp.TenSP + N' ×' + CONVERT(varchar(10), cts.SoLuong) FROM dbo.CHI_TIET_HOA_DON_SP cts JOIN dbo.SAN_PHAM sp ON sp.MaSP = cts.MaSP WHERE cts.MaHD = hd.MaHD),
                  N'Hóa đơn dịch vụ'
                ) AS noiDung
         FROM dbo.HOA_DON hd
         JOIN dbo.HOI_VIEN hv ON hv.MaHV = hd.MaHV
         JOIN dbo.NHAN_VIEN nv ON nv.MaNV = hd.MaNV
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = hd.MaCN
         WHERE (@cn IS NULL OR hd.MaCN = @cn)
         ORDER BY hd.NgayLap DESC, hd.MaHD DESC`,
        { lim: limit, cn: maCN ?? null },
      );
      return r.recordset;
    }),

  doanhThuCongTy: ({ ky, ngay }) =>
    wrap(async () => {
      const { tu, den } = periodRange(ky, ngay);
      const t0 = performance.now();
      const dt = await query<{ maCN: number; tenCN: string; soHoaDon: number; doanhThu: number }>(
        `SELECT cn.MaCN AS maCN, cn.TenCN AS tenCN,
                ISNULL(SUM(t.SoHoaDon), 0) AS soHoaDon,
                CAST(ISNULL(SUM(t.DoanhThu), 0) AS float) AS doanhThu
         FROM dbo.CHI_NHANH cn
         LEFT JOIN dbo.TH_DOANH_THU_NGAY t ON t.MaCN = cn.MaCN AND t.Ngay >= ${D("@tu")} AND t.Ngay <= ${D("@den")}
         GROUP BY cn.MaCN, cn.TenCN
         ORDER BY doanhThu DESC`,
        { tu, den },
      );
      const ciRes = await query<{ maCN: number; luot: number }>(
        `SELECT MaCN AS maCN, COUNT(*) AS luot
         FROM dbo.CHECK_IN
         WHERE ThoiGianVao >= @rtu AND ThoiGianVao < @rden
         GROUP BY MaCN`,
        { rtu: `${tu}T00:00:00`, rden: `${addDays(den, 1)}T00:00:00` },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const ciMap = new Map(ciRes.recordset.map((x) => [x.maCN, x.luot]));
      const tongDoanhThu = dt.recordset.reduce((s, r) => s + r.doanhThu, 0);
      const tongHoaDon = dt.recordset.reduce((s, r) => s + r.soHoaDon, 0);
      const tongCheckIn = ciRes.recordset.reduce((s, r) => s + r.luot, 0);
      return {
        ky, tu, den, tongDoanhThu, tongHoaDon, tongCheckIn, elapsedMs,
        chiNhanh: dt.recordset.map((r) => ({
          ...r,
          tyTrong: tongDoanhThu > 0 ? Number(((r.doanhThu / tongDoanhThu) * 100).toFixed(1)) : 0,
          luotCheckIn: ciMap.get(r.maCN) ?? 0,
        })),
      };
    }),

  topGoi6Thang: (ngay) =>
    wrap(async () => {
      const tu = `${addDays(ngay, -180)}T00:00:00`;
      const den = `${addDays(ngay, 1)}T00:00:00`;
      const r = await query<Omit<TopGoi6ThangRow, "tyTrong">>(
        `SELECT g.MaGoi AS maGoi, g.TenGoi AS tenGoi, g.LoaiGoi AS loaiGoi,
                SUM(ct.SoLuong) AS soLuongBan, CAST(SUM(ct.TongTien) AS float) AS doanhThu
         FROM dbo.HOA_DON hd
         JOIN dbo.CHI_TIET_HOA_DON ct ON ct.MaHD = hd.MaHD
         JOIN dbo.GOI_DICH_VU g ON g.MaGoi = ct.MaGoi
         WHERE hd.NgayLap >= @tu AND hd.NgayLap < @den
         GROUP BY g.MaGoi, g.TenGoi, g.LoaiGoi
         ORDER BY doanhThu DESC`,
        { tu, den },
      );
      const total = r.recordset.reduce((s, x) => s + x.doanhThu, 0);
      return r.recordset.map((x) => ({
        ...x, tyTrong: total > 0 ? Number(((x.doanhThu / total) * 100).toFixed(1)) : 0,
      }));
    }),

  phanBoHang: () =>
    wrap(async () => {
      const r = await query<Omit<PhanBoHangRow, "tyLe">>(
        `SELECT h.MaHang AS maHang, h.TenHang AS tenHang,
                CAST(h.NguongChiTieuToiThieu AS float) AS nguongChiTieuToiThieu,
                COUNT(hv.MaHV) AS soHoiVien,
                CAST(ISNULL(AVG(hv.TongChiTieuNam), 0) AS float) AS chiTieuTB
         FROM dbo.HANG_HOI_VIEN h
         LEFT JOIN dbo.HOI_VIEN hv ON hv.MaHang = h.MaHang
         GROUP BY h.MaHang, h.TenHang, h.NguongChiTieuToiThieu
         ORDER BY h.NguongChiTieuToiThieu ASC`,
      );
      const total = r.recordset.reduce((s, x) => s + x.soHoiVien, 0) || 1;
      return r.recordset.map((x) => ({
        ...x, tyLe: Number(((x.soHoiVien / total) * 100).toFixed(1)), chiTieuTB: Math.round(x.chiTieuTB),
      }));
    }),

  nhatKyDoiSoat: (limit = 50) =>
    wrap(async () => {
      if (!(await tableExists("NHAT_KY_DOI_SOAT"))) return [];
      const r = await query<NhatKyDoiSoatRow>(
        `SELECT TOP (@lim) ds.MaDoiSoat AS maDoiSoat, CONVERT(varchar(19), ds.ThoiDiem, 120) AS thoiDiem,
                ds.MaHV AS maHV, hv.HoTen AS hoTen,
                CAST(ds.ChiTieuCu AS float) AS chiTieuCu, CAST(ds.ChiTieuMoi AS float) AS chiTieuMoi,
                ds.DiemCu AS diemCu, ds.DiemMoi AS diemMoi,
                hc.TenHang AS tenHangCu, hm.TenHang AS tenHangMoi, ds.GhiChu AS ghiChu
         FROM dbo.NHAT_KY_DOI_SOAT ds
         JOIN dbo.HOI_VIEN hv ON hv.MaHV = ds.MaHV
         LEFT JOIN dbo.HANG_HOI_VIEN hc ON hc.MaHang = ds.MaHangCu
         LEFT JOIN dbo.HANG_HOI_VIEN hm ON hm.MaHang = ds.MaHangMoi
         ORDER BY ds.MaDoiSoat DESC`,
        { lim: limit },
      );
      return r.recordset;
    }),

  chayDoiSoatDem: (ngay) =>
    wrap(async () => {
      if (!(await tableExists("NHAT_KY_DOI_SOAT"))) {
        throw new AppError("Chưa chạy script data/03_NangCap_VaiTro_DoiSoat.sql để tạo bảng NHAT_KY_DOI_SOAT và sp_DoiSoatDem.", "rule");
      }
      const t0 = performance.now();
      const r = await query<{ NgayDoiSoat: string; SoHoiVienDieuChinh: number }>(
        `EXEC dbo.sp_DoiSoatDem @NgayThamChieu = @d;`,
        { d: ngay ?? null },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      return {
        ngayDoiSoat: String(r.recordset[0]?.NgayDoiSoat ?? ngay ?? "").slice(0, 10),
        soHoiVienDieuChinh: r.recordset[0]?.SoHoiVienDieuChinh ?? 0,
        elapsedMs,
      };
    }),

  // --- Vấn đề 5: Nhân sự toàn hệ thống, Điều chuyển, Lương & Hoa hồng ---
  dsNhanVien: ({ maCN, chucVu, trangThai, q, limit = 100 }) =>
    wrap(async () => {
      const id = q && /^\d+$/.test(q) ? Number(q) : null;
      const r = await query<NhanVien>(
        `SELECT TOP (@lim) nv.MaNV AS maNV, nv.HoTen AS hoTen, nv.SDT AS sdt, nv.ChucVu AS chucVu,
                nv.MaCN AS maCN, cn.TenCN AS tenCN,
                CONVERT(varchar(10), nv.NgayVaoLam, 23) AS ngayVaoLam,
                nv.TrangThai AS trangThai, CAST(nv.LuongCoBan AS float) AS luongCoBan
         FROM dbo.NHAN_VIEN nv
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = nv.MaCN
         WHERE (@cn IS NULL OR nv.MaCN = @cn)
           AND (@cv IS NULL OR nv.ChucVu = @cv)
           AND (@tt IS NULL OR nv.TrangThai = @tt)
           AND (@like IS NULL OR nv.HoTen LIKE @like OR nv.SDT LIKE @like OR nv.MaNV = @id)
         ORDER BY nv.MaNV`,
        { lim: limit, cn: maCN ?? null, cv: chucVu ?? null, tt: trangThai ?? null, like: q ? like(q) : null, id },
      );
      return r.recordset;
    }),

  taoNhanVien: (i) =>
    wrap(async () => {
      const r = await query<{ id: number }>(
        `INSERT dbo.NHAN_VIEN(MaCN, HoTen, SDT, ChucVu, NgayVaoLam, TrangThai, LuongCoBan)
         VALUES (@cn, @ten, @sdt, @chucVu, CONVERT(date, @ngay, 23), @trangThai, @luong);
         DECLARE @id int = CONVERT(int, SCOPE_IDENTITY());
         INSERT dbo.LICH_SU_CONG_TAC(MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc)
         VALUES (@id, CONVERT(date, @ngay, 23), @cn, @chucVu, NULL);
         INSERT dbo.LICH_SU_LUONG(MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc)
         VALUES (@id, CONVERT(date, @ngay, 23), @luong, NULL);
         SELECT @id AS id;`,
        { cn: i.maCN, ten: i.hoTen, sdt: i.sdt, chucVu: i.chucVu, ngay: i.ngayVaoLam, trangThai: i.trangThai, luong: money(i.luongCoBan) },
      );
      return { maNV: r.recordset[0].id };
    }),

  suaNhanVien: (maNV, i) =>
    wrap(async () => {
      const sets: string[] = [];
      const p: Record<string, never | string | number | null | ReturnType<typeof money>> = { id: maNV };
      if (i.maCN !== undefined) { sets.push("MaCN = @cn"); p.cn = i.maCN; }
      if (i.hoTen !== undefined) { sets.push("HoTen = @ten"); p.ten = i.hoTen; }
      if (i.sdt !== undefined) { sets.push("SDT = @sdt"); p.sdt = i.sdt; }
      if (i.chucVu !== undefined) { sets.push("ChucVu = @chucVu"); p.chucVu = i.chucVu; }
      if (i.ngayVaoLam !== undefined) { sets.push("NgayVaoLam = CONVERT(date, @ngay, 23)"); p.ngay = i.ngayVaoLam; }
      if (i.trangThai !== undefined) { sets.push("TrangThai = @trangThai"); p.trangThai = i.trangThai; }
      if (i.luongCoBan !== undefined) { sets.push("LuongCoBan = @luong"); p.luong = money(i.luongCoBan); }
      if (!sets.length) return;
      const r = await query<{ n: number }>(
        `UPDATE dbo.NHAN_VIEN SET ${sets.join(", ")} WHERE MaNV = @id; SELECT @@ROWCOUNT AS n;`,
        p,
      );
      if (!r.recordset[0].n) throw new AppError("Không tìm thấy nhân viên.", "notfound");
    }),

  xoaNhanVien: (maNV) =>
    wrap(async () => {
      const r = await query<{ n: number }>(
        `SELECT (SELECT COUNT(*) FROM dbo.HOA_DON WHERE MaNV=@id)+(SELECT COUNT(*) FROM dbo.LICH_HEN_PT WHERE MaPT=@id)+(SELECT COUNT(*) FROM dbo.CHI_TIET_HOA_HONG WHERE MaNV=@id)+(SELECT COUNT(*) FROM dbo.BANG_LUONG_THANG WHERE MaNV=@id)+(SELECT COUNT(*) FROM dbo.TAI_KHOAN WHERE MaNV=@id) AS n;`,
        { id: maNV },
      );
      if (r.recordset[0].n > 0) throw new AppError("Không thể xóa nhân viên đã có tài khoản hoặc dữ liệu nghiệp vụ.", "rule");
      await query(`DELETE dbo.LICH_SU_CONG_TAC WHERE MaNV=@id; DELETE dbo.LICH_SU_LUONG WHERE MaNV=@id; DELETE dbo.NHAN_VIEN WHERE MaNV=@id;`, { id: maNV });
    }),

  timNhanVien: (maNV) =>
    wrap(async () => {
      const r = await query<NhanVien>(
        `SELECT nv.MaNV AS maNV, nv.HoTen AS hoTen, nv.SDT AS sdt, nv.ChucVu AS chucVu,
                nv.MaCN AS maCN, cn.TenCN AS tenCN,
                CONVERT(varchar(10), nv.NgayVaoLam, 23) AS ngayVaoLam,
                nv.TrangThai AS trangThai, CAST(nv.LuongCoBan AS float) AS luongCoBan
         FROM dbo.NHAN_VIEN nv JOIN dbo.CHI_NHANH cn ON cn.MaCN = nv.MaCN
         WHERE nv.MaNV = @id`,
        { id: maNV },
      );
      return r.recordset[0] ?? null;
    }),

  lichSuCongTac: (maNV) =>
    wrap(async () => {
      const r = await query<LichSuCongTac>(
        `SELECT ct.MaNV AS maNV, CONVERT(varchar(10), ct.NgayBatDau, 23) AS ngayBatDau,
                CONVERT(varchar(10), ct.NgayKetThuc, 23) AS ngayKetThuc,
                ct.MaCN AS maCN, cn.TenCN AS tenCN, ct.ChucVu AS chucVu
         FROM dbo.LICH_SU_CONG_TAC ct
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = ct.MaCN
         WHERE ct.MaNV = @id
         ORDER BY ct.NgayBatDau DESC`,
        { id: maNV },
      );
      return r.recordset;
    }),

  chiNhanhTaiThoiDiem: (maNV, ngay) =>
    wrap(async () => {
      const r = await query<{ maCN: number; tenCN: string; chucVu: string | null }>(
        `SELECT f.MaCN AS maCN, cn.TenCN AS tenCN, f.ChucVu AS chucVu
         FROM dbo.fn_ChiNhanhTaiThoiDiem(@nv, ${D("@d")}) f
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = f.MaCN`,
        { nv: maNV, d: ngay },
      );
      return r.recordset[0] ?? null;
    }),

  ptTaiChiNhanhNgay: (maCN, ngay) =>
    wrap(async () => {
      const r = await query<{ maNV: number; hoTen: string; chucVu: string | null; ngayBatDau: string; ngayKetThuc: string | null }>(
        `DECLARE @d date = ${D("@ngay")};
         SELECT TOP (200) ct.MaNV AS maNV, nv.HoTen AS hoTen, ct.ChucVu AS chucVu,
                CONVERT(varchar(10), ct.NgayBatDau, 23) AS ngayBatDau,
                CONVERT(varchar(10), ct.NgayKetThuc, 23) AS ngayKetThuc
         FROM dbo.LICH_SU_CONG_TAC ct
         JOIN dbo.NHAN_VIEN nv ON nv.MaNV = ct.MaNV
         WHERE ct.MaCN = @cn AND ct.NgayBatDau <= @d AND (ct.NgayKetThuc IS NULL OR ct.NgayKetThuc >= @d)
           AND ct.ChucVu LIKE N'PT%'
         ORDER BY ct.MaNV`,
        { cn: maCN, ngay },
      );
      return r.recordset;
    }),

  dieuChuyenNhanVien: ({ maNV, maCNMoi, ngayChuyen, chucVuMoi }) =>
    wrap(async () => {
      await query(
        `EXEC dbo.sp_DieuChuyenNhanVien @MaNV = @nv, @MaCN_Moi = @cn, @NgayChuyen = @d, @ChucVuMoi = @cv;`,
        { nv: maNV, cn: maCNMoi, d: { type: sql.Date, value: ngayChuyen }, cv: chucVuMoi ?? null },
      );
    }),

  lichSuLuong: (maNV) =>
    wrap(async () => {
      const r = await query<LichSuLuong>(
        `SELECT MaNV AS maNV, CONVERT(varchar(10), NgayHieuLuc, 23) AS ngayHieuLuc,
                CONVERT(varchar(10), NgayHetHieuLuc, 23) AS ngayHetHieuLuc,
                CAST(MucLuong AS float) AS mucLuong
         FROM dbo.LICH_SU_LUONG WHERE MaNV = @id ORDER BY NgayHieuLuc DESC`,
        { id: maNV },
      );
      return r.recordset;
    }),

  capNhatLuong: ({ maNV, mucLuongMoi, ngayHieuLuc }) =>
    wrap(async () => {
      await query(
        `EXEC dbo.sp_CapNhatLuong @MaNV = @nv, @MucLuongMoi = @luong, @NgayHieuLuc = @d;`,
        { nv: maNV, luong: money(mucLuongMoi), d: { type: sql.Date, value: ngayHieuLuc } },
      );
    }),

  tinhLuongThang: (thang, nam) =>
    wrap(async () => {
      const t0 = performance.now();
      const r = await query<{ Thang: number; Nam: number; SoBangLuong: number; SoDongHoaHong: number; TongBuoiPT: number }>(
        `EXEC dbo.sp_TinhLuongThang @Thang = @t, @Nam = @n;`,
        { t: thang, n: nam },
      );
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const sum = await query<{ tongHH: number }>(
        `SELECT CAST(ISNULL(SUM(ThanhTien), 0) AS float) AS tongHH FROM dbo.CHI_TIET_HOA_HONG WHERE Thang = @t AND Nam = @n`,
        { t: thang, n: nam },
      );
      const row = r.recordset[0];
      return {
        thang: row.Thang, nam: row.Nam, soBangLuong: row.SoBangLuong,
        soDongHoaHong: row.SoDongHoaHong, tongBuoiPT: row.TongBuoiPT,
        tongHoaHong: sum.recordset[0]?.tongHH ?? 0, elapsedMs,
      };
    }),

  bangLuongThang: ({ thang, nam, maNV, maCN, limit = 100 }) =>
    wrap(async () => {
      const rows = await query<Omit<BangLuongRow, "chiTietHoaHong">>(
        `SELECT TOP (@lim) bl.MaNV AS maNV, nv.HoTen AS hoTen, nv.ChucVu AS chucVu,
                bl.Thang AS thang, bl.Nam AS nam,
                CAST(bl.LuongCoBan AS float) AS luongCoBan,
                CAST(bl.TongHoaHong AS float) AS tongHoaHong,
                CAST(bl.TongThucLanh AS float) AS tongThucLanh
         FROM dbo.BANG_LUONG_THANG bl
         JOIN dbo.NHAN_VIEN nv ON nv.MaNV = bl.MaNV
         WHERE bl.Thang = @t AND bl.Nam = @n
           AND (@nv IS NULL OR bl.MaNV = @nv)
           AND (@cn IS NULL OR nv.MaCN = @cn OR EXISTS (
             SELECT 1 FROM dbo.CHI_TIET_HOA_HONG c WHERE c.MaNV = bl.MaNV AND c.Thang = bl.Thang AND c.Nam = bl.Nam AND c.MaCN = @cn
           ))
         ORDER BY bl.TongHoaHong DESC, bl.MaNV`,
        { lim: limit, t: thang, n: nam, nv: maNV ?? null, cn: maCN ?? null },
      );
      if (!rows.recordset.length) return [];
      const ids = rows.recordset.map((r) => r.maNV).join(",");
      const ct = await query<ChiTietHoaHongRow>(
        `SELECT c.MaNV AS maNV, c.Thang AS thang, c.Nam AS nam, c.MaCN AS maCN, cn.TenCN AS tenCN,
                c.MaChinhSach AS maChinhSach, c.SoBuoi AS soBuoi,
                CAST(c.DonGia AS float) AS donGia, CAST(c.ThanhTien AS float) AS thanhTien
         FROM dbo.CHI_TIET_HOA_HONG c
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = c.MaCN
         WHERE c.Thang = @t AND c.Nam = @n AND c.MaNV IN (SELECT TRY_CAST(value AS int) FROM STRING_SPLIT(@ids, ','))
         ORDER BY c.MaNV, c.MaCN, c.MaChinhSach`,
        { t: thang, n: nam, ids },
      );
      const map = new Map<number, ChiTietHoaHongRow[]>();
      for (const x of ct.recordset) map.set(x.maNV, [...(map.get(x.maNV) ?? []), x]);
      return rows.recordset.map((r) => ({ ...r, chiTietHoaHong: map.get(r.maNV) ?? [] }));
    }),

  doiChieuNS1e: (thang, nam) =>
    wrap(async () => {
      const pad = (x: number) => String(x).padStart(2, "0");
      const dau = `${nam}-${pad(thang)}-01`;
      const last = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
      const cuoi = `${nam}-${pad(thang)}-${pad(last)}`;
      const r = await query<{ tongBuoi: number; saiCu: number; saiMoi: number }>(
        `SELECT COUNT(*) AS tongBuoi,
                ISNULL(SUM(CASE WHEN nv.MaCN <> lh.MaCN THEN 1 ELSE 0 END), 0) AS saiCu,
                ISNULL(SUM(CASE WHEN ct.MaCN IS NULL OR ct.MaCN <> lh.MaCN THEN 1 ELSE 0 END), 0) AS saiMoi
         FROM dbo.LICH_HEN_PT lh
         JOIN dbo.NHAN_VIEN nv ON nv.MaNV = lh.MaPT
         OUTER APPLY dbo.fn_ChiNhanhTaiThoiDiem(lh.MaPT, lh.NgayGio) ct
         WHERE lh.TrangThai = N'DaHoanThanh'
           AND lh.NgayGio >= ${D("@dau")} AND lh.NgayGio <= ${D("@cuoi")}`,
        { dau, cuoi },
      );
      const row = r.recordset[0];
      const out: DoiChieuNS1e = {
        thang, nam, tongBuoi: row.tongBuoi, saiThietKeCu: row.saiCu, saiThietKeMoi: row.saiMoi,
        tyLeSaiCu: row.tongBuoi > 0 ? Number(((row.saiCu / row.tongBuoi) * 100).toFixed(1)) : 0,
      };
      return out;
    }),

  // --- Tổng quan, Gói dịch vụ, Tài khoản & Nhật ký ---
  tongQuan: (ngay, maCN) =>
    wrap(async () => {
      const { tu, den } = periodRange("thang", ngay);
      const r = await query<TongQuan>(
        `DECLARE @d date = ${D("@ngay")};
         SELECT (SELECT CASE WHEN @cn IS NULL THEN COUNT(*) ELSE 1 END FROM dbo.CHI_NHANH) AS chiNhanh,
                (SELECT COUNT(*) FROM dbo.GOI_DICH_VU WHERE TrangThai = N'Dang kinh doanh') AS goiDangKinhDoanh,
                (SELECT COUNT(DISTINCT MaHV) FROM dbo.HOC_VIEN_GOI_TAP WHERE TrangThai = N'ConHieuLuc' AND NgayHetHan >= @d) AS hoiVienConGoi,
                (SELECT COUNT(*) FROM dbo.LICH_HEN_PT WHERE TrangThai = N'DaDat' AND NgayGio >= @d AND (@cn IS NULL OR MaCN = @cn)) AS lichSapToi,
                (SELECT COUNT(*) FROM dbo.HOC_VIEN_GOI_TAP
                  WHERE TrangThai = N'ConHieuLuc' AND NgayHetHan >= @d AND NgayHetHan <= DATEADD(DAY, 7, @d)) AS sapHetHan7Ngay,
                CAST((SELECT ISNULL(SUM(DoanhThu), 0) FROM dbo.TH_DOANH_THU_NGAY
                  WHERE Ngay >= ${D("@tu")} AND Ngay <= ${D("@den")} AND (@cn IS NULL OR MaCN = @cn)) AS float) AS tongDoanhThuThang,
                (SELECT COUNT(*) FROM dbo.CHECK_IN
                  WHERE ThoiGianVao >= @ciTu AND ThoiGianVao < @ciDen AND (@cn IS NULL OR MaCN = @cn)) AS luotCheckInHomNay,
                (SELECT COUNT(*) FROM dbo.TON_KHO tk JOIN dbo.SAN_PHAM sp ON sp.MaSP = tk.MaSP
                  WHERE tk.SoLuongTon <= sp.MucTonToiThieu AND (@cn IS NULL OR tk.MaCN = @cn)) AS sanPhamSapHet`,
        { ngay, cn: maCN ?? null, tu, den, ciTu: `${ngay}T00:00:00`, ciDen: `${addDays(ngay, 1)}T00:00:00` },
      );
      return r.recordset[0];
    }),

  danhSachGoi: ({ maCN, q, loai, trangThai }) =>
    wrap(async () => {
      const goi = await query<Omit<GoiDichVu, "banTaiChiNhanh" | "thieuDichVu" | "daBanTaiCN" | "dangHieuLucTaiCN">>(
        `SELECT MaGoi AS maGoi, TenGoi AS tenGoi, LoaiGoi AS loaiGoi, ThoiHanThang AS thoiHanThang,
                SoBuoiPT AS soBuoiPT, CAST(GiaTien AS float) AS giaTien, TrangThai AS trangThai
         FROM dbo.GOI_DICH_VU
         WHERE (@like IS NULL OR TenGoi LIKE @like)
           AND (@loai IS NULL OR LoaiGoi = @loai)
           AND (@tt IS NULL OR TrangThai = @tt)
         ORDER BY MaGoi`,
        { like: q ? like(q) : null, loai: loai ?? null, tt: trangThai ?? null },
      );
      const dv = await query<{ TenDV: string }>(
        `SELECT dv.TenDV FROM dbo.CN_DICH_VU x JOIN dbo.DICH_VU dv ON dv.MaDV = x.MaDV WHERE x.MaCN = @cn`,
        { cn: maCN },
      );
      const coDV = new Set(dv.recordset.map((r) => r.TenDV));
      const ban = await query<{ MaGoi: number; daBan: number; dangHL: number }>(
        `SELECT ct.MaGoi, COUNT(*) AS daBan,
                ISNULL(SUM(CASE WHEN g.TrangThai = N'ConHieuLuc' THEN 1 ELSE 0 END), 0) AS dangHL
         FROM dbo.HOA_DON hd
         JOIN dbo.CHI_TIET_HOA_DON ct ON ct.MaHD = hd.MaHD
         LEFT JOIN dbo.HOC_VIEN_GOI_TAP g ON g.MaHVGoi = ct.MaHVGoi
         WHERE hd.MaCN = @cn
         GROUP BY ct.MaGoi`,
        { cn: maCN },
      );
      const bm = new Map(ban.recordset.map((r) => [r.MaGoi, r]));
      return goi.recordset.map((g) => {
        const need = DICH_VU_YEU_CAU[g.loaiGoi ?? ""] ?? [];
        const thieu = need.filter((n) => !coDV.has(n));
        const b = bm.get(g.maGoi);
        return {
          ...g,
          banTaiChiNhanh: thieu.length === 0 && g.trangThai === GOI_TRANG_THAI.dangBan,
          thieuDichVu: thieu,
          daBanTaiCN: b?.daBan ?? 0,
          dangHieuLucTaiCN: b?.dangHL ?? 0,
        };
      });
    }),

  taoGoi: (i) =>
    wrap(async () => {
      const r = await query<{ id: number }>(
        `INSERT dbo.GOI_DICH_VU(TenGoi, LoaiGoi, ThoiHanThang, SoBuoiPT, GiaTien, TrangThai)
         VALUES (@ten, @loai, @th, @sb, @gia, @tt);
         SELECT CONVERT(int, SCOPE_IDENTITY()) AS id;`,
        { ten: i.tenGoi, loai: i.loaiGoi, th: i.thoiHanThang, sb: i.soBuoiPT, gia: money(i.giaTien), tt: i.trangThai },
      );
      return { maGoi: r.recordset[0].id };
    }),

  suaGoi: (maGoi, i) =>
    wrap(async () => {
      const sets: string[] = [];
      const p: Record<string, never | string | number | null | ReturnType<typeof money>> = { id: maGoi };
      if (i.tenGoi !== undefined) { sets.push("TenGoi = @ten"); p.ten = i.tenGoi; }
      if (i.loaiGoi !== undefined) { sets.push("LoaiGoi = @loai"); p.loai = i.loaiGoi; }
      if (i.thoiHanThang !== undefined) { sets.push("ThoiHanThang = @th"); p.th = i.thoiHanThang; }
      if (i.soBuoiPT !== undefined) { sets.push("SoBuoiPT = @sb"); p.sb = i.soBuoiPT; }
      if (i.giaTien !== undefined) { sets.push("GiaTien = @gia"); p.gia = money(i.giaTien); }
      if (i.trangThai !== undefined) { sets.push("TrangThai = @tt"); p.tt = i.trangThai; }
      if (!sets.length) return;
      const r = await query<{ n: number }>(
        `UPDATE dbo.GOI_DICH_VU SET ${sets.join(", ")} WHERE MaGoi = @id; SELECT @@ROWCOUNT AS n;`,
        p,
      );
      if (!r.recordset[0].n) throw new AppError("Không tìm thấy gói dịch vụ.", "notfound");
    }),

  xoaGoi: (maGoi) =>
    wrap(async () => {
      const r = await query<{ n: number }>(
        `SELECT (SELECT COUNT(*) FROM dbo.HOC_VIEN_GOI_TAP WHERE MaGoi=@id)+(SELECT COUNT(*) FROM dbo.CHI_TIET_HOA_DON WHERE MaGoi=@id) AS n;`,
        { id: maGoi },
      );
      if (r.recordset[0].n > 0) throw new AppError("Không thể xóa gói đã được mua hoặc đang gắn với hội viên.", "rule");
      await query(`DELETE dbo.GOI_DICH_VU WHERE MaGoi=@id;`, { id: maGoi });
    }),

  goiCuaHoiVien: (maHV) =>
    wrap(async () => {
      const r = await query<GoiCuaToi>(
        `SELECT g.MaHVGoi AS maHVGoi, g.MaGoi AS maGoi, d.TenGoi AS tenGoi, d.LoaiGoi AS loaiGoi,
                CONVERT(varchar(10), g.NgayBatDau, 23) AS ngayBatDau, CONVERT(varchar(10), g.NgayHetHan, 23) AS ngayHetHan,
                g.SoBuoiPTConLai AS soBuoiPTConLai, g.TrangThai AS trangThai,
                DATEDIFF(DAY, CAST(SYSDATETIME() AS date), g.NgayHetHan) AS conLaiNgay
         FROM dbo.HOC_VIEN_GOI_TAP g JOIN dbo.GOI_DICH_VU d ON d.MaGoi = g.MaGoi
         WHERE g.MaHV = @hv
         ORDER BY CASE WHEN g.TrangThai = N'ConHieuLuc' THEN 0 ELSE 1 END, g.NgayHetHan DESC`,
        { hv: maHV },
      );
      return r.recordset;
    }),

  timTaiKhoan: (ten) =>
    wrap(async () => {
      const r = await query<TaiKhoanDangNhap>(`${TK_SELECT} WHERE tk.TenDangNhap = @t`, { t: ten });
      return r.recordset[0] ?? null;
    }),

  timTaiKhoanTheoMa: (maTK) =>
    wrap(async () => {
      const r = await query<TaiKhoanDangNhap>(`${TK_SELECT} WHERE tk.MaTK = @id`, { id: maTK });
      return r.recordset[0] ?? null;
    }),

  dangNhapThatBai: (maTK) =>
    wrap(async () => {
      await query(
        `UPDATE dbo.TAI_KHOAN
         SET KhoaDen = CASE WHEN SoLanSaiLienTiep + 1 >= 5 THEN DATEADD(MINUTE, 15, SYSDATETIME()) ELSE KhoaDen END,
             SoLanSaiLienTiep = CASE WHEN SoLanSaiLienTiep + 1 >= 5 THEN 0 ELSE SoLanSaiLienTiep + 1 END
         WHERE MaTK = @id`,
        { id: maTK },
      );
    }),

  dangNhapThanhCong: (maTK) =>
    wrap(async () => {
      await query(`UPDATE dbo.TAI_KHOAN SET SoLanSaiLienTiep = 0, KhoaDen = NULL, DangNhapCuoi = SYSDATETIME() WHERE MaTK = @id`, { id: maTK });
    }),

  dsTaiKhoan: ({ q, vaiTro }) =>
    wrap(async () => {
      const r = await query<TaiKhoan>(
        `SELECT TOP (200) tk.MaTK AS maTK, tk.TenDangNhap AS tenDangNhap, tk.VaiTro AS vaiTro, tk.HoTen AS hoTen,
                tk.MaNV AS maNV, tk.MaHV AS maHV, nv.MaCN AS maCN, cn.TenCN AS tenCN,
                tk.TrangThai AS trangThai, CONVERT(varchar(19), tk.DangNhapCuoi, 120) AS dangNhapCuoi,
                CONVERT(varchar(10), tk.NgayTao, 23) AS ngayTao
         FROM dbo.TAI_KHOAN tk
         LEFT JOIN dbo.NHAN_VIEN nv ON nv.MaNV = tk.MaNV
         LEFT JOIN dbo.CHI_NHANH cn ON cn.MaCN = nv.MaCN
         WHERE (@like IS NULL OR tk.TenDangNhap LIKE @like OR tk.HoTen LIKE @like) AND (@vt IS NULL OR tk.VaiTro = @vt)
         ORDER BY tk.MaTK DESC`,
        { like: q ? like(q) : null, vt: vaiTro ?? null },
      );
      return r.recordset;
    }),

  taoTaiKhoan: (i) =>
    wrap(async () => {
      let hoTen = i.hoTen ?? "";
      if (["QuanLyCN", "LeTan", "BanHang", "PT"].includes(i.vaiTro)) {
        const r = await query<{ HoTen: string }>(`SELECT HoTen FROM dbo.NHAN_VIEN WHERE MaNV = @id`, { id: i.maNV ?? 0 });
        if (!r.recordset.length) throw new AppError("Không tìm thấy nhân viên với mã này.", "notfound");
        hoTen = r.recordset[0].HoTen;
      } else if (i.vaiTro === "HoiVien") {
        const r = await query<{ HoTen: string }>(`SELECT HoTen FROM dbo.HOI_VIEN WHERE MaHV = @id`, { id: i.maHV ?? 0 });
        if (!r.recordset.length) throw new AppError("Không tìm thấy hội viên với mã này.", "notfound");
        hoTen = r.recordset[0].HoTen;
      }
      if (!hoTen) throw new AppError("Thiếu họ tên cho tài khoản Ban giám đốc.");
      try {
        const r = await query<{ id: number }>(
          `INSERT dbo.TAI_KHOAN(TenDangNhap, MatKhauHash, VaiTro, HoTen, MaNV, MaHV) VALUES (@t, @h, @vt, @ten, @nv, @hv);
           SELECT CONVERT(int, SCOPE_IDENTITY()) AS id;`,
          {
            t: i.tenDangNhap, h: i.hash, vt: i.vaiTro, ten: hoTen,
            nv: i.vaiTro !== "HoiVien" ? (i.maNV ?? null) : null,
            hv: i.vaiTro === "HoiVien" ? (i.maHV ?? null) : null,
          },
        );
        return { maTK: r.recordset[0].id, hoTen };
      } catch (e) {
        if (/UX_TK_/.test((e as Error).message)) throw new AppError("Tên đăng nhập đã tồn tại hoặc người này đã có tài khoản.");
        throw e;
      }
    }),

  capNhatMatKhau: (maTK, hash) =>
    wrap(async () => {
      await query(`UPDATE dbo.TAI_KHOAN SET MatKhauHash = @h, SoLanSaiLienTiep = 0, KhoaDen = NULL WHERE MaTK = @id`, { id: maTK, h: hash });
    }),

  datKhoaTaiKhoan: (maTK, khoa) =>
    wrap(async () => {
      await query(`UPDATE dbo.TAI_KHOAN SET TrangThai = @tt WHERE MaTK = @id`, { id: maTK, tt: khoa ? "Khoa" : "HoatDong" });
    }),

  ghiNhatKy: (e) =>
    wrap(async () => {
      await query(
        `INSERT dbo.NHAT_KY(MaTK, TenDangNhap, VaiTro, HanhDong, DoiTuong, MaDoiTuong, ChiTiet, DiaChiIP) VALUES (@tk, @tdn, @vt, @hd, @dt, @mdt, @ct, @ip)`,
        { tk: e.maTK, tdn: e.tenDangNhap, vt: e.vaiTro, hd: e.hanhDong, dt: e.doiTuong, mdt: e.maDoiTuong, ct: e.chiTiet, ip: e.ip },
      );
    }),

  dsNhatKy: ({ q, hanhDong, limit }) =>
    wrap(async () => {
      const r = await query<NhatKy>(
        `SELECT TOP (@lim) MaNK AS maNK, CONVERT(varchar(19), ThoiGian, 120) AS thoiGian, TenDangNhap AS tenDangNhap, VaiTro AS vaiTro,
                HanhDong AS hanhDong, DoiTuong AS doiTuong, MaDoiTuong AS maDoiTuong, ChiTiet AS chiTiet, DiaChiIP AS ip
         FROM dbo.NHAT_KY
         WHERE (@hd IS NULL OR HanhDong = @hd) AND (@like IS NULL OR TenDangNhap LIKE @like OR ChiTiet LIKE @like OR MaDoiTuong LIKE @like)
         ORDER BY MaNK DESC`,
        { lim: limit, hd: hanhDong ?? null, like: q ? like(q) : null },
      );
      return r.recordset;
    }),
};
