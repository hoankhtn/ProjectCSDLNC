/* =====================================================================
   FITLIFE HUB - PHAN HE NHAN SU
   File 04: Function (inline table-valued function) + kiem thu
   Chay SAU file 01 va 02.

   Vi sao dung inline TVF (khong dung scalar function):
   - Inline TVF duoc "bung" thang vao ke hoach truy van cua cau lenh goi no
     (nhu mot view co tham so), nen optimizer van dung duoc index cua
     LICH_SU_CONG_TAC va chay set-based khi dung voi CROSS APPLY.
   - Scalar UDF bi goi tung dong, de gay cham khi xu ly hang chuc nghin buoi PT.
   ===================================================================== */
USE FitLifeHub;
GO

DROP FUNCTION IF EXISTS dbo.fn_ChiNhanhTaiThoiDiem;
DROP FUNCTION IF EXISTS dbo.fn_LuongTaiNgay;
DROP FUNCTION IF EXISTS dbo.fn_MucHoaHongTaiNgay;
GO

-- 1. Chi nhanh + chuc vu cua nhan vien tai mot ngay (cot loi cua NS1)
CREATE FUNCTION dbo.fn_ChiNhanhTaiThoiDiem (@MaNV VARCHAR(10), @Ngay DATE)
RETURNS TABLE
AS
RETURN
(
    SELECT ct.MaNV, ct.MaCN, ct.ChucVu, ct.NgayBatDau, ct.NgayKetThuc
    FROM dbo.LICH_SU_CONG_TAC ct
    WHERE ct.MaNV = @MaNV
      AND ct.NgayBatDau <= @Ngay
      AND (ct.NgayKetThuc IS NULL OR ct.NgayKetThuc >= @Ngay)
);
GO

-- 2. Muc luong co ban hieu luc tai mot ngay
CREATE FUNCTION dbo.fn_LuongTaiNgay (@MaNV VARCHAR(10), @Ngay DATE)
RETURNS TABLE
AS
RETURN
(
    SELECT TOP (1) ls.MaNV, ls.MucLuong, ls.NgayHieuLuc
    FROM dbo.LICH_SU_LUONG ls
    WHERE ls.MaNV = @MaNV AND ls.NgayHieuLuc <= @Ngay
    ORDER BY ls.NgayHieuLuc DESC
);
GO

-- 3. Chinh sach hoa hong hieu luc tai mot ngay
CREATE FUNCTION dbo.fn_MucHoaHongTaiNgay (@Ngay DATE)
RETURNS TABLE
AS
RETURN
(
    SELECT cs.MaChinhSach, cs.MucHoaHongBuoi
    FROM dbo.HOA_HONG_PT cs
    WHERE cs.NgayHieuLuc <= @Ngay
      AND (cs.NgayHetHieuLuc IS NULL OR cs.NgayHetHieuLuc >= @Ngay)
);
GO

/* ---------------------------------------------------------------------
   KIEM THU (chay tung khoi)
   --------------------------------------------------------------------- */

-- T1. NV00101 chuyen CN02 -> CN07 ngay 2026-10-10 (mong doi: CN02 roi CN07)
SELECT '2026-10-09' AS Ngay, * FROM dbo.fn_ChiNhanhTaiThoiDiem('NV00101', '2026-10-09')
UNION ALL
SELECT '2026-10-10', * FROM dbo.fn_ChiNhanhTaiThoiDiem('NV00101', '2026-10-10');
GO

-- T2. Dung function cho ca thang 10/2026: so buoi sai so voi LICH_HEN_PT.MaCN (mong doi = 0,
--     tong buoi = 13528 neu dung bo du lieu mac dinh)
SET STATISTICS IO ON; SET STATISTICS TIME ON;
SELECT COUNT(*) AS TongBuoi,
       SUM(CASE WHEN f.MaCN <> b.MaCN THEN 1 ELSE 0 END) AS SoBuoiSai
FROM dbo.v_BuoiPT_HoanThanh b
CROSS APPLY dbo.fn_ChiNhanhTaiThoiDiem(b.MaPT, b.NgayTap) f
WHERE b.NgayGio >= '2026-10-01' AND b.NgayGio < '2026-11-01';
SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO

-- T3. Luong va hoa hong tai ngay (NV00001, 2025-07-25: muc luong moi 10.200.000 va chinh sach HH02)
SELECT l.*, h.*
FROM dbo.fn_LuongTaiNgay('NV00001', '2025-07-25') l
CROSS JOIN dbo.fn_MucHoaHongTaiNgay('2025-07-25') h;
GO
