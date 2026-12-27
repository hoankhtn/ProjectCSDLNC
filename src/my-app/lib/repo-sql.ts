import { query, money, getPool, sql } from "./db";
import type { Repo, LichSuFilter } from "./repo";
import { AppError, fromSql } from "./errors";
import { DICH_VU_YEU_CAU, GOI_TRANG_THAI } from "./util";
import type {
  ChiNhanh, DichVuChiNhanh, GoiDichVu, GoiPTHoiVien, HoiVien, KhungGio, LichHen,
  NhanVienTaiKhoan, PT, SapHetHanRow, StaffRole, TongQuan, TaiKhoan, TaiKhoanDangNhap, NhatKy, GoiCuaToi,
} from "./types";

const TK_SELECT = `SELECT MaTK AS maTK, TenDangNhap AS tenDangNhap, VaiTro AS vaiTro, HoTen AS hoTen, MaNV AS maNV, MaHV AS maHV,
  TrangThai AS trangThai, CONVERT(varchar(19), DangNhapCuoi, 120) AS dangNhapCuoi, CONVERT(varchar(10), NgayTao, 23) AS ngayTao,
  MatKhauHash AS matKhauHash, SoLanSaiLienTiep AS soLanSai,
  CAST(CASE WHEN KhoaDen > SYSDATETIME() THEN 1 ELSE 0 END AS bit) AS dangKhoa
  FROM dbo.TAI_KHOAN`;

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

  nhanVienTheoMa: (maNV) =>
    wrap(async () => {
      const r = await query<NhanVienTaiKhoan>(
        `SELECT TOP (1) nv.MaNV AS maNV, nv.HoTen AS hoTen, nv.MaCN AS maCN,
                CASE
                  WHEN nv.ChucVu LIKE N'PT%' THEN 'PT'
                  WHEN nv.ChucVu LIKE N'%Le tan%' OR nv.ChucVu LIKE N'%Lễ tân%' THEN 'LeTan'
                  WHEN nv.ChucVu LIKE N'%Nhan vien ban hang%' OR nv.ChucVu LIKE N'%Nhân viên bán hàng%' THEN 'NVBH'
                END AS vaiTro
         FROM dbo.NHAN_VIEN nv
         WHERE nv.MaNV = @id AND nv.TrangThai = N'Dang lam'
           AND (nv.ChucVu LIKE N'PT%' OR nv.ChucVu LIKE N'%Le tan%' OR nv.ChucVu LIKE N'%Lễ tân%'
                OR nv.ChucVu LIKE N'%Nhan vien ban hang%' OR nv.ChucVu LIKE N'%Nhân viên bán hàng%')`,
        { id: maNV },
      );
      return r.recordset[0] ?? null;
    }),

  timNhanVien: (vaiTro: StaffRole, q) =>
    wrap(async () => {
      const patterns = {
        PT: "PT%",
        LeTan: "%le tan%",
        NVBH: "%nhan vien ban hang%",
      } satisfies Record<StaffRole, string>;
      const r = await query<NhanVienTaiKhoan>(
        `SELECT TOP (20) nv.MaNV AS maNV, nv.HoTen AS hoTen, nv.MaCN AS maCN, @role AS vaiTro
         FROM dbo.NHAN_VIEN nv
         WHERE nv.TrangThai = N'Dang lam'
           AND (LOWER(nv.ChucVu) LIKE @job OR (@role = 'LeTan' AND nv.ChucVu LIKE N'%Lễ tân%')
                OR (@role = 'NVBH' AND nv.ChucVu LIKE N'%Nhân viên bán hàng%'))
           AND (@like IS NULL OR nv.HoTen LIKE @like OR nv.MaNV = @id)
         ORDER BY nv.MaNV`,
        { role: vaiTro, job: patterns[vaiTro].toLowerCase(), like: q ? like(q) : null, id: q && /^\d+$/.test(q) ? Number(q) : null },
      );
      return r.recordset;
    }),

  timHoiVien: (q) =>
    wrap(async () => {
      const id = /^\d+$/.test(q) ? Number(q) : null;
      const r = await query<HoiVien>(
        `SELECT TOP (10) hv.MaHV AS maHV, hv.HoTen AS hoTen, hv.SDT AS sdt, hv.Email AS email, h.TenHang AS tenHang
         FROM dbo.HOI_VIEN hv
         LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang
         WHERE (@id IS NOT NULL AND hv.MaHV = @id) OR hv.HoTen LIKE @like OR hv.SDT LIKE @like
         ORDER BY hv.MaHV`,
        { id, like: like(q) },
      );
      return r.recordset;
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
        // Cung ket qua voi fn_ChiNhanhTaiThoiDiem nhung dung index (MaCN, NgayBatDau) thay vi quet tung PT.
        const r = await query<PT>(
          `DECLARE @d date = ${D("@ngay")};
           SELECT TOP (60) nv.MaNV AS maPT, nv.HoTen AS hoTen, nv.SDT AS sdt
           FROM dbo.LICH_SU_CONG_TAC ct
           JOIN dbo.NHAN_VIEN nv ON nv.MaNV = ct.MaNV
           WHERE ct.MaCN = @cn AND ct.NgayBatDau <= @d AND (ct.NgayKetThuc IS NULL OR ct.NgayKetThuc >= @d)
             AND ct.ChucVu LIKE N'PT%' AND nv.ChucVu LIKE N'PT%' AND nv.TrangThai = N'Dang lam'
             AND (@like IS NULL OR nv.HoTen LIKE @like OR nv.MaNV = @id)
           ORDER BY nv.MaNV`,
          params,
        );
        return r.recordset;
      }
      const r = await query<PT>(
        `SELECT TOP (20) nv.MaNV AS maPT, nv.HoTen AS hoTen, nv.SDT AS sdt
         FROM dbo.NHAN_VIEN nv
         WHERE nv.ChucVu LIKE N'PT%' AND nv.TrangThai = N'Dang lam'
           AND (@like IS NULL OR nv.HoTen LIKE @like OR nv.MaNV = @id)
         ORDER BY nv.MaNV`,
        params,
      );
      return r.recordset;
    }),

  lichTrongNgay: (maPT, maHV, ngay, maCN) =>
    wrap(async () => {
      const base = `
        SELECT lh.MaLH AS maLH, lh.MaPT AS maPT, lh.MaHV AS maHV, hv.HoTen AS tenHV, pt.HoTen AS tenPT,
               CONVERT(varchar(5), lh.GioBatDau, 108) AS gioBatDau,
               CONVERT(varchar(5), lh.GioKetThuc, 108) AS gioKetThuc, lh.TrangThai AS trangThai
        FROM dbo.LICH_HEN_PT lh
        JOIN dbo.HOI_VIEN hv ON hv.MaHV = lh.MaHV
        JOIN dbo.NHAN_VIEN pt ON pt.MaNV = lh.MaPT
        WHERE lh.NgayGio = ${D("@ngay")} AND lh.TrangThai IN (N'DaDat', N'DaHoanThanh')
          AND (@cn IS NULL OR lh.MaCN = @cn)`;
      const a = await query<KhungGio>(base + ` AND lh.MaPT = @pt ORDER BY lh.GioBatDau`, { ngay, pt: maPT, cn: maCN ?? null });
      const b = maHV
        ? await query<KhungGio>(base + ` AND lh.MaHV = @hv ORDER BY lh.GioBatDau`, { ngay, hv: maHV, cn: maCN ?? null })
        : { recordset: [] as KhungGio[] };
      return { pt: a.recordset, hoiVien: b.recordset };
    }),

  // Toan bo kiem soat overbooking nam o sp_DatLichHenPT (applock + UPDLOCK/HOLDLOCK + trigger + unique index).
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
      const rows = await query<LichHen>(
        `SELECT lh.MaLH AS maLH, lh.MaPT AS maPT, pt.HoTen AS tenPT, lh.MaHV AS maHV, hv.HoTen AS tenHV,
                lh.MaCN AS maCN, cn.TenCN AS tenCN,
                CONVERT(varchar(10), lh.NgayGio, 23) AS ngay,
                CONVERT(varchar(5), lh.GioBatDau, 108) AS gioBatDau,
                CONVERT(varchar(5), lh.GioKetThuc, 108) AS gioKetThuc,
                lh.TrangThai AS trangThai,
                CAST(CASE WHEN lh.TrangThai = N'DaDat' AND ${START_AT("lh")} > SYSDATETIME() THEN 1 ELSE 0 END AS bit) AS coTheHuy
         FROM dbo.LICH_HEN_PT lh
         JOIN dbo.NHAN_VIEN pt ON pt.MaNV = lh.MaPT
         JOIN dbo.HOI_VIEN hv ON hv.MaHV = lh.MaHV
         JOIN dbo.CHI_NHANH cn ON cn.MaCN = lh.MaCN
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
      // OUTPUT ... INTO bat buoc vi bang co trigger.
      const r = await query<{ n: number }>(
        `DECLARE @t TABLE (MaLH int);
         UPDATE lh SET TrangThai = N'DaHuy'
         OUTPUT inserted.MaLH INTO @t
         FROM dbo.LICH_HEN_PT lh
         WHERE lh.MaLH = @id AND lh.TrangThai = N'DaDat' AND ${START_AT("lh")} > SYSDATETIME()
           AND (@hv IS NULL OR lh.MaHV = @hv) AND (@cn IS NULL OR lh.MaCN = @cn);
         SELECT COUNT(*) AS n FROM @t;`,
        { id: maLH, hv: maHV ?? null, cn: maCN ?? null },
      );
      if (r.recordset[0].n > 0) return;
      const cur = await query<{ TrangThai: string }>(
        `SELECT TrangThai FROM dbo.LICH_HEN_PT WHERE MaLH = @id AND (@hv IS NULL OR MaHV = @hv) AND (@cn IS NULL OR MaCN = @cn)`,
        { id: maLH, hv: maHV ?? null, cn: maCN ?? null },
      );
      if (!cur.recordset.length) throw new AppError("Không tìm thấy lịch hẹn.", "notfound");
      if (cur.recordset[0].TrangThai !== "DaDat")
        throw new AppError("Chỉ có thể hủy lịch ở trạng thái “Đã đặt”.", "rule");
      throw new AppError("Lịch hẹn đã đến giờ hoặc đã qua, không thể hủy.", "rule");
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

  sapHetHan: ({ ngay, soNgay }) =>
    wrap(async () => {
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
         ORDER BY g.NgayHetHan, hv.HoTen`,
        { ngay, n: soNgay },
      );
      return { ngayThamChieu: ngay, soNgay, rows: r.recordset };
    }),

  tongQuan: (ngay) =>
    wrap(async () => {
      const r = await query<TongQuan>(
        `DECLARE @d date = ${D("@ngay")};
         SELECT (SELECT COUNT(*) FROM dbo.CHI_NHANH) AS chiNhanh,
                (SELECT COUNT(*) FROM dbo.GOI_DICH_VU WHERE TrangThai = N'Dang kinh doanh') AS goiDangKinhDoanh,
                (SELECT COUNT(DISTINCT MaHV) FROM dbo.HOC_VIEN_GOI_TAP WHERE TrangThai = N'ConHieuLuc' AND NgayHetHan >= @d) AS hoiVienConGoi,
                (SELECT COUNT(*) FROM dbo.LICH_HEN_PT WHERE TrangThai = N'DaDat' AND NgayGio >= @d) AS lichSapToi,
                (SELECT COUNT(*) FROM dbo.HOC_VIEN_GOI_TAP
                  WHERE TrangThai = N'ConHieuLuc' AND NgayHetHan >= @d AND NgayHetHan <= DATEADD(DAY, 7, @d)) AS sapHetHan7Ngay`,
        { ngay },
      );
      return r.recordset[0];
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
      const r = await query<TaiKhoanDangNhap>(`${TK_SELECT} WHERE TenDangNhap = @t`, { t: ten });
      return r.recordset[0] ?? null;
    }),

  timTaiKhoanTheoMa: (maTK) =>
    wrap(async () => {
      const r = await query<TaiKhoanDangNhap>(`${TK_SELECT} WHERE MaTK = @id`, { id: maTK });
      return r.recordset[0] ?? null;
    }),

  dangNhapThatBai: (maTK) =>
    wrap(async () => {
      // 5 lan sai lien tiep => khoa 15 phut.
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
        `SELECT TOP (200) MaTK AS maTK, TenDangNhap AS tenDangNhap, VaiTro AS vaiTro, HoTen AS hoTen, MaNV AS maNV, MaHV AS maHV,
                TrangThai AS trangThai, CONVERT(varchar(19), DangNhapCuoi, 120) AS dangNhapCuoi, CONVERT(varchar(10), NgayTao, 23) AS ngayTao
         FROM dbo.TAI_KHOAN
         WHERE (@like IS NULL OR TenDangNhap LIKE @like OR HoTen LIKE @like) AND (@vt IS NULL OR VaiTro = @vt)
         ORDER BY MaTK DESC`,
        { like: q ? like(q) : null, vt: vaiTro ?? null },
      );
      return r.recordset;
    }),

  taoTaiKhoan: (i) =>
    wrap(async () => {
      let hoTen = i.hoTen ?? "";
      if (i.vaiTro === "PT" || i.vaiTro === "LeTan" || i.vaiTro === "NVBH") {
        const employee = await sqlRepo.nhanVienTheoMa(i.maNV ?? 0);
        if (!employee || employee.vaiTro !== i.vaiTro) throw new AppError("Không tìm thấy nhân viên phù hợp với vai trò này.", "notfound");
        hoTen = employee.hoTen;
      } else if (i.vaiTro === "HoiVien") {
        const r = await query<{ HoTen: string }>(`SELECT HoTen FROM dbo.HOI_VIEN WHERE MaHV = @id`, { id: i.maHV ?? 0 });
        if (!r.recordset.length) throw new AppError("Không tìm thấy hội viên với mã này.", "notfound");
        hoTen = r.recordset[0].HoTen;
      }
      if (!hoTen) throw new AppError("Thiếu họ tên cho tài khoản quản lý.");
      try {
        const r = await query<{ id: number }>(
          `INSERT dbo.TAI_KHOAN(TenDangNhap, MatKhauHash, VaiTro, HoTen, MaNV, MaHV) VALUES (@t, @h, @vt, @ten, @nv, @hv);
           SELECT CONVERT(int, SCOPE_IDENTITY()) AS id;`,
          { t: i.tenDangNhap, h: i.hash, vt: i.vaiTro, ten: hoTen, nv: i.maNV ?? null, hv: i.vaiTro === "HoiVien" ? (i.maHV ?? null) : null },
        );
        return { maTK: r.recordset[0].id, hoTen };
      } catch (e) {
        if (/UX_TK_/.test((e as Error).message)) throw new AppError("Tên đăng nhập đã tồn tại hoặc người này đã có tài khoản.");
        throw e;
      }
    }),

  dangKyHoiVien: (i) =>
    wrap(async () => {
      const tx = new sql.Transaction(await getPool());
      await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
      try {
        const phoneRequest = new sql.Request(tx);
        phoneRequest.input("phone", sql.VarChar(15), i.sdt);
        const phone = await phoneRequest.query<{ MaHV: number }>(
          "SELECT TOP (1) MaHV FROM dbo.HOI_VIEN WITH (UPDLOCK, HOLDLOCK) WHERE SDT = @phone",
        );
        if (phone.recordset.length) throw new AppError("Số điện thoại đã được đăng ký.");

        if (i.email) {
          const emailRequest = new sql.Request(tx);
          emailRequest.input("email", sql.VarChar(254), i.email);
          const email = await emailRequest.query<{ MaHV: number }>(
            "SELECT TOP (1) MaHV FROM dbo.HOI_VIEN WITH (UPDLOCK, HOLDLOCK) WHERE Email = @email",
          );
          if (email.recordset.length) throw new AppError("Email đã được đăng ký.");
        }

        const memberRequest = new sql.Request(tx);
        memberRequest.input("name", sql.NVarChar(100), i.hoTen);
        memberRequest.input("phone", sql.VarChar(15), i.sdt);
        memberRequest.input("email", sql.VarChar(254), i.email);
        const member = await memberRequest.query<{ MaHV: number }>(
          "INSERT dbo.HOI_VIEN(HoTen, SDT, Email) OUTPUT INSERTED.MaHV VALUES (@name, @phone, @email)",
        );
        const maHV = member.recordset[0].MaHV;

        const accountRequest = new sql.Request(tx);
        accountRequest.input("username", sql.VarChar(50), i.tenDangNhap);
        accountRequest.input("hash", sql.VarChar(255), i.hash);
        accountRequest.input("name", sql.NVarChar(100), i.hoTen);
        accountRequest.input("member", sql.Int, maHV);
        const account = await accountRequest.query<{ MaTK: number }>(
          "INSERT dbo.TAI_KHOAN(TenDangNhap, MatKhauHash, VaiTro, HoTen, MaHV) VALUES (@username, @hash, 'HoiVien', @name, @member); SELECT CONVERT(int, SCOPE_IDENTITY()) AS MaTK",
        );
        await tx.commit();
        return { maTK: account.recordset[0].MaTK, maHV, hoTen: i.hoTen };
      } catch (e) {
        await tx.rollback();
        if (e && typeof e === "object" && "number" in e && ((e as { number?: number }).number === 2601 || (e as { number?: number }).number === 2627)) {
          throw new AppError("Tên đăng nhập đã tồn tại.");
        }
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
