/* =====================================================================
   FITLIFE HUB - PHAN HE NHAN SU
   File 03: Kiem thu kich ban NS1..NS6 (co / khong co giai phap)
   Chay SAU file 01 va 02. Chay TUNG KHOI (boi den -> F5), khong chay ca file mot lan.

   Cach do cho moi khoi:
     - Bat "Include Actual Execution Plan" (Ctrl+M) de chup plan.
     - Tab "Messages" cho logical reads / CPU time / elapsed time (STATISTICS IO, TIME).
     - CHECKPOINT + DBCC DROPCLEANBUFFERS xoa cache de do cold cache
       (chi dung tren may dev, can quyen sysadmin).
     - Chay moi truy van 2-3 lan, lay lan on dinh; ghi vao bang so sanh trong bao cao.

   Cac khoi khong de lai du lieu: kich ban ghi (NS2, NS4) bao trong
   BEGIN TRAN ... ROLLBACK.
   ===================================================================== */
USE FitLifeHub;
GO

/* ---------------------------------------------------------------------
   KHOI 0. CHUAN BI + KIEM TRA TINH NHAT QUAN
   --------------------------------------------------------------------- */
-- Ban sao dang HEAP (khong index) cua LICH_SU_CONG_TAC lam moc "truoc khi co index"
DROP TABLE IF EXISTS dbo.LSCT_HEAP;
SELECT * INTO dbo.LSCT_HEAP FROM dbo.LICH_SU_CONG_TAC;
GO

-- Ho so NV hien tai phai khop giai doan cong tac dang mo (ket qua mong doi: 0)
SELECT COUNT(*) AS SoNV_LechChiNhanhHoacChucVu
FROM dbo.NHAN_VIEN nv
LEFT JOIN dbo.LICH_SU_CONG_TAC ct ON ct.MaNV = nv.MaNV AND ct.NgayKetThuc IS NULL
WHERE nv.TrangThai = 'Dang lam'
  AND (ct.MaNV IS NULL OR ct.MaCN <> nv.MaCN OR ct.ChucVu <> nv.ChucVu);

-- Luong hien tai trong NHAN_VIEN phai khop muc luong dang mo (ket qua mong doi: 0)
SELECT COUNT(*) AS SoNV_LechLuong
FROM dbo.NHAN_VIEN nv
LEFT JOIN dbo.LICH_SU_LUONG l ON l.MaNV = nv.MaNV AND l.NgayHetHieuLuc IS NULL
WHERE nv.TrangThai = 'Dang lam' AND (l.MaNV IS NULL OR l.MucLuong <> nv.LuongCoBan);
GO


/* =====================================================================
   NS1. XAC DINH CHI NHANH CUA PT TAI THOI DIEM DAY  (doc, rat cao)
   ===================================================================== */

-- NS1a. Tra cuu 1 lan: truoc (heap) va sau (clustered PK) --------------------
CHECKPOINT; DBCC DROPCLEANBUFFERS;
SET STATISTICS IO ON; SET STATISTICS TIME ON;

DECLARE @MaPT VARCHAR(10) = 'NV00001', @t DATE = '2026-06-15';

PRINT N'=== TRUOC: LSCT_HEAP (khong index) ===';
SELECT MaCN FROM dbo.LSCT_HEAP
WHERE MaNV = @MaPT AND NgayBatDau <= @t AND (NgayKetThuc IS NULL OR NgayKetThuc >= @t);

CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== SAU: LICH_SU_CONG_TAC (clustered PK MaNV, NgayBatDau) ===';
SELECT MaCN FROM dbo.LICH_SU_CONG_TAC
WHERE MaNV = @MaPT AND NgayBatDau <= @t AND (NgayKetThuc IS NULL OR NgayKetThuc >= @t);

SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO

-- NS1b. 2000 lan tra cuu lien tiep (mo phong tinh luong tung buoi) ------------
SET NOCOUNT ON;
DECLARE @Lan INT = 2000, @i INT = 0, @MaNV VARCHAR(10), @kq VARCHAR(10), @t0 DATETIME2;

SET @t0 = SYSDATETIME();
WHILE @i < @Lan
BEGIN
    SET @MaNV = 'NV' + RIGHT('00000' + CAST(1 + (@i * 37) % 10000 AS VARCHAR(5)), 5);
    SELECT @kq = MaCN FROM dbo.LSCT_HEAP
    WHERE MaNV = @MaNV AND NgayBatDau <= '2026-06-15' AND (NgayKetThuc IS NULL OR NgayKetThuc >= '2026-06-15');
    SET @i += 1;
END
PRINT N'TRUOC (heap)      : ' + CAST(DATEDIFF(MILLISECOND, @t0, SYSDATETIME()) AS NVARCHAR(20)) + N' ms / ' + CAST(@Lan AS NVARCHAR(10)) + N' lan';

SET @i = 0; SET @t0 = SYSDATETIME();
WHILE @i < @Lan
BEGIN
    SET @MaNV = 'NV' + RIGHT('00000' + CAST(1 + (@i * 37) % 10000 AS VARCHAR(5)), 5);
    SELECT @kq = MaCN FROM dbo.LICH_SU_CONG_TAC
    WHERE MaNV = @MaNV AND NgayBatDau <= '2026-06-15' AND (NgayKetThuc IS NULL OR NgayKetThuc >= '2026-06-15');
    SET @i += 1;
END
PRINT N'SAU (clustered PK): ' + CAST(DATEDIFF(MILLISECOND, @t0, SYSDATETIME()) AS NVARCHAR(20)) + N' ms / ' + CAST(@Lan AS NVARCHAR(10)) + N' lan';
GO

-- NS1c. Chieu nguoc: chi nhanh X co nhung PT nao tai ngay t ---------------------
SET STATISTICS IO ON; SET STATISTICS TIME ON;
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== TRUOC: heap ===';
SELECT MaNV FROM dbo.LSCT_HEAP
WHERE MaCN = 'CN03' AND ChucVu = 'PT'
  AND NgayBatDau <= '2026-06-15' AND (NgayKetThuc IS NULL OR NgayKetThuc >= '2026-06-15');

CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== SAU: IX_LSCT_MACN_THOIGIAN ===';
SELECT MaNV FROM dbo.LICH_SU_CONG_TAC
WHERE MaCN = 'CN03' AND ChucVu = 'PT'
  AND NgayBatDau <= '2026-06-15' AND (NgayKetThuc IS NULL OR NgayKetThuc >= '2026-06-15');
SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO

-- NS1d. Tong hop so buoi PT theo chi nhanh trong 1 thang (join voi LICH_HEN_PT)
--   3 buoc de tach rieng tac dong cua tung giai phap.
--   LUU Y: voi truy van tong hop ca thang, optimizer co the chon HASH JOIN + scan
--   ca o buoc 2 va 3; khi do khac biet cua LSCT nho. Bao cao trung thuc ket qua do
--   (loi ich chinh cua index LSCT nam o tra cuu diem NS1a/NS1b).
DECLARE @Dau DATE = '2026-10-01', @DauSau DATE = '2026-11-01';
SET STATISTICS IO ON; SET STATISTICS TIME ON;

-- Buoc 1: khong index LICH_HEN_PT, LSCT dang heap
DROP INDEX IF EXISTS IX_LHPT_TRANGTHAI_NGAYGIO ON dbo.LICH_HEN_PT;   -- sua ten neu dung bang that
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== BUOC 1: khong index LICH_HEN_PT + LSCT heap ===';
SELECT ct.MaCN, COUNT(*) AS SoBuoi
FROM dbo.v_BuoiPT_HoanThanh b
JOIN dbo.LSCT_HEAP ct
  ON ct.MaNV = b.MaPT AND b.NgayTap >= ct.NgayBatDau
 AND (ct.NgayKetThuc IS NULL OR b.NgayTap <= ct.NgayKetThuc)
WHERE b.NgayGio >= @Dau AND b.NgayGio < @DauSau
GROUP BY ct.MaCN ORDER BY ct.MaCN;

-- Buoc 2: tao index LICH_HEN_PT, LSCT van heap
CREATE INDEX IX_LHPT_TRANGTHAI_NGAYGIO
    ON dbo.LICH_HEN_PT (TrangThai, NgayGio) INCLUDE (MaPT, MaCN);
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== BUOC 2: co index LICH_HEN_PT + LSCT heap ===';
SELECT ct.MaCN, COUNT(*) AS SoBuoi
FROM dbo.v_BuoiPT_HoanThanh b
JOIN dbo.LSCT_HEAP ct
  ON ct.MaNV = b.MaPT AND b.NgayTap >= ct.NgayBatDau
 AND (ct.NgayKetThuc IS NULL OR b.NgayTap <= ct.NgayKetThuc)
WHERE b.NgayGio >= @Dau AND b.NgayGio < @DauSau
GROUP BY ct.MaCN ORDER BY ct.MaCN;

-- Buoc 3: LSCT that (co clustered PK + index phu)
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== BUOC 3: co index LICH_HEN_PT + LSCT that ===';
SELECT ct.MaCN, COUNT(*) AS SoBuoi
FROM dbo.v_BuoiPT_HoanThanh b
JOIN dbo.LICH_SU_CONG_TAC ct
  ON ct.MaNV = b.MaPT AND b.NgayTap >= ct.NgayBatDau
 AND (ct.NgayKetThuc IS NULL OR b.NgayTap <= ct.NgayKetThuc)
WHERE b.NgayGio >= @Dau AND b.NgayGio < @DauSau
GROUP BY ct.MaCN ORDER BY ct.MaCN;

SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO

-- NS1e. TINH DUNG DAN (minh chung cho van de 5 cua de) -------------------------
--   Thiet ke cu : chi nhanh cua buoi tap = NHAN_VIEN.MaCN (chi nhanh HIEN TAI)
--   Thiet ke moi: chi nhanh cua buoi tap = LICH_SU_CONG_TAC tai ngay tap
--   Doi chieu voi LICH_HEN_PT.MaCN (chi nhanh thuc te noi buoi tap dien ra).
DECLARE @Dau DATE = '2026-10-01', @DauSau DATE = '2026-11-01';

SELECT COUNT(*) AS TongBuoi,
       SUM(CASE WHEN nv.MaCN <> b.MaCN THEN 1 ELSE 0 END) AS Sai_ThietKeCu,
       SUM(CASE WHEN ct.MaCN <> b.MaCN THEN 1 ELSE 0 END) AS Sai_ThietKeMoi
FROM dbo.v_BuoiPT_HoanThanh b
JOIN dbo.NHAN_VIEN nv ON nv.MaNV = b.MaPT
JOIN dbo.LICH_SU_CONG_TAC ct
  ON ct.MaNV = b.MaPT AND b.NgayTap >= ct.NgayBatDau
 AND (ct.NgayKetThuc IS NULL OR b.NgayTap <= ct.NgayKetThuc)
WHERE b.NgayGio >= @Dau AND b.NgayGio < @DauSau;

-- Vi du cu the: 1 PT chuyen chi nhanh GIUA thang 10/2026
SELECT TOP (1) ct.MaNV, ct.MaCN AS CN_Moi, ct.NgayBatDau AS NgayChuyen
INTO #VD
FROM dbo.LICH_SU_CONG_TAC ct
WHERE ct.ChucVu = 'PT' AND ct.NgayBatDau BETWEEN '2026-10-08' AND '2026-10-22'
  AND EXISTS (SELECT 1 FROM dbo.v_BuoiPT_HoanThanh b
              WHERE b.MaPT = ct.MaNV AND b.NgayTap < ct.NgayBatDau AND b.NgayGio >= @Dau)
  AND EXISTS (SELECT 1 FROM dbo.v_BuoiPT_HoanThanh b
              WHERE b.MaPT = ct.MaNV AND b.NgayTap >= ct.NgayBatDau AND b.NgayGio < @DauSau)
ORDER BY ct.MaNV;

SELECT * FROM #VD;

SELECT b.MaPT, nv.MaCN AS CN_TheoThietKeCu, ct.MaCN AS CN_TheoThietKeMoi, b.MaCN AS CN_ThucTe,
       COUNT(*) AS SoBuoi
FROM #VD vd
JOIN dbo.v_BuoiPT_HoanThanh b ON b.MaPT = vd.MaNV AND b.NgayGio >= @Dau AND b.NgayGio < @DauSau
JOIN dbo.NHAN_VIEN nv ON nv.MaNV = b.MaPT
JOIN dbo.LICH_SU_CONG_TAC ct
  ON ct.MaNV = b.MaPT AND b.NgayTap >= ct.NgayBatDau
 AND (ct.NgayKetThuc IS NULL OR b.NgayTap <= ct.NgayKetThuc)
GROUP BY b.MaPT, nv.MaCN, ct.MaCN, b.MaCN
ORDER BY ct.MaCN;
DROP TABLE #VD;
GO


/* =====================================================================
   NS2. DIEU CHUYEN NHAN VIEN  (ghi, thap)
   Moi khoi bao trong transaction va ROLLBACK de khong doi du lieu.
   ===================================================================== */

-- NS2a. Dieu chuyen thanh cong -------------------------------------------------
DECLARE @MaNV VARCHAR(10), @CnCu VARCHAR(10), @CnMoi VARCHAR(10);
SELECT TOP (1) @MaNV = MaNV, @CnCu = MaCN FROM dbo.NHAN_VIEN
WHERE TrangThai = 'Dang lam' AND ChucVu = 'PT' ORDER BY MaNV;
SET @CnMoi = CASE WHEN @CnCu = 'CN01' THEN 'CN02' ELSE 'CN01' END;

BEGIN TRAN;
    PRINT N'--- Truoc ---';
    SELECT MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc FROM dbo.LICH_SU_CONG_TAC
    WHERE MaNV = @MaNV ORDER BY NgayBatDau DESC OFFSET 0 ROWS FETCH NEXT 3 ROWS ONLY;

    EXEC dbo.sp_DieuChuyenNhanVien @MaNV = @MaNV, @MaCN_Moi = @CnMoi,
                                   @ChucVuMoi = 'PT', @NgayBatDau = '2026-12-01';

    PRINT N'--- Sau ---';
    SELECT MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc FROM dbo.LICH_SU_CONG_TAC
    WHERE MaNV = @MaNV ORDER BY NgayBatDau DESC OFFSET 0 ROWS FETCH NEXT 3 ROWS ONLY;
    SELECT MaNV, MaCN, ChucVu FROM dbo.NHAN_VIEN WHERE MaNV = @MaNV;
ROLLBACK;
GO

-- NS2b. Cac truong hop phai bi tu choi (moi dong phai in "OK - loi nhu mong doi") ---
DECLARE @MaNV VARCHAR(10), @CnCu VARCHAR(10), @CnKhac VARCHAR(10), @NvNghi VARCHAR(10);
SELECT TOP (1) @MaNV = MaNV, @CnCu = MaCN FROM dbo.NHAN_VIEN
WHERE TrangThai = 'Dang lam' AND ChucVu = 'PT' ORDER BY MaNV;
SET @CnKhac = CASE WHEN @CnCu = 'CN01' THEN 'CN02' ELSE 'CN01' END;
SELECT TOP (1) @NvNghi = MaNV FROM dbo.NHAN_VIEN WHERE TrangThai = 'Nghi viec' ORDER BY MaNV;

-- (1) ngay dieu chuyen truoc ngay bat dau giai doan hien tai
BEGIN TRAN;
BEGIN TRY
    EXEC dbo.sp_DieuChuyenNhanVien @MaNV, @CnKhac, 'PT', '2019-01-01';
    PRINT N'(1) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(1) OK - loi: ' + ERROR_MESSAGE(); END CATCH
IF @@TRANCOUNT > 0 ROLLBACK;

-- (2) nhan vien da nghi viec
BEGIN TRAN;
BEGIN TRY
    EXEC dbo.sp_DieuChuyenNhanVien @NvNghi, @CnKhac, 'PT', '2025-12-01';
    PRINT N'(2) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(2) OK - loi : ' + ERROR_MESSAGE(); END CATCH
IF @@TRANCOUNT > 0 ROLLBACK;

-- (3) chuyen den chi nhanh khong ton tai
BEGIN TRAN;
BEGIN TRY
    EXEC dbo.sp_DieuChuyenNhanVien @MaNV, 'CN99', 'PT', '2026-12-01';
    PRINT N'(3) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(3) OK - loi : ' + ERROR_MESSAGE(); END CATCH
IF @@TRANCOUNT > 0 ROLLBACK;

-- (4) chi nhanh + chuc vu khong doi
BEGIN TRAN;
BEGIN TRY
    EXEC dbo.sp_DieuChuyenNhanVien @MaNV, @CnCu, 'PT', '2026-12-01';
    PRINT N'(4) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(4) OK - loi: ' + ERROR_MESSAGE(); END CATCH
IF @@TRANCOUNT > 0 ROLLBACK;
GO

-- NS2c. Trigger / index chong chong lan khi INSERT truc tiep (khong qua SP) -------
--   Khong boc BEGIN TRAN: trigger tu ROLLBACK, neu chen thanh cong ngoai y muon
--   thi du lieu bi doi (chay lai file 02 de khoi phuc).
DECLARE @MaNV VARCHAR(10), @BD DATE, @CN VARCHAR(10);
SELECT TOP (1) @MaNV = MaNV, @BD = NgayBatDau, @CN = MaCN
FROM dbo.LICH_SU_CONG_TAC WHERE NgayKetThuc IS NOT NULL ORDER BY MaNV, NgayBatDau;

-- (1) chen giai doan DA DONG nam chong len giai doan da dong khac -> trigger
BEGIN TRY
    INSERT dbo.LICH_SU_CONG_TAC (MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc)
    VALUES (@MaNV, DATEADD(DAY, 1, @BD), @CN, 'PT', DATEADD(DAY, 2, @BD));
    PRINT N'(1) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(1) OK - trigger chan: ' + ERROR_MESSAGE(); END CATCH

-- (2) chen giai doan thu 2 dang mo cho NV dang lam -> filtered unique index
SELECT TOP (1) @MaNV = MaNV, @CN = MaCN FROM dbo.NHAN_VIEN WHERE TrangThai = 'Dang lam' ORDER BY MaNV;
BEGIN TRY
    INSERT dbo.LICH_SU_CONG_TAC (MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc)
    VALUES (@MaNV, '2030-01-01', @CN, 'PT', NULL);
    PRINT N'(2) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(2) OK - unique index chan: ' + ERROR_MESSAGE(); END CATCH
GO


/* =====================================================================
   NS3. TINH LUONG + HOA HONG THANG  (batch, 1 lan/thang)
   ===================================================================== */
DECLARE @t0 DATETIME2 = SYSDATETIME();
EXEC dbo.sp_TinhLuongThang @Thang = 10, @Nam = 2026, @InKetQua = 1;
PRINT N'sp_TinhLuongThang(10/2026) chay mat ' + CAST(DATEDIFF(MILLISECOND, @t0, SYSDATETIME()) AS NVARCHAR(20)) + N' ms';
GO

-- NS3b. Doi chieu: tong so buoi trong CTHH = so buoi PT hoan thanh trong thang (hieu = 0)
SELECT (SELECT ISNULL(SUM(SoBuoi), 0) FROM dbo.CHI_TIET_HOA_HONG WHERE Nam = 2026 AND Thang = 10) AS TongBuoi_CTHH,
       (SELECT COUNT(*) FROM dbo.v_BuoiPT_HoanThanh WHERE NgayGio >= '2026-10-01' AND NgayGio < '2026-11-01') AS TongBuoi_LichHen;

-- NS3c. Bang luong khop tong CTHH (so dong sai = 0)
SELECT COUNT(*) AS SoBangLuong_SaiHoaHong
FROM dbo.BANG_LUONG_THANG b
OUTER APPLY (SELECT SUM(ThanhTien) AS Tong FROM dbo.CHI_TIET_HOA_HONG c
             WHERE c.MaNV = b.MaNV AND c.Thang = b.Thang AND c.Nam = b.Nam) h
WHERE b.Nam = 2026 AND b.Thang = 10 AND b.TongHoaHong <> ISNULL(h.Tong, 0);

-- NS3d. Phieu luong 1 PT co chuyen chi nhanh trong thang (tach theo chi nhanh)
DECLARE @MaNV VARCHAR(10);
SELECT TOP (1) @MaNV = MaNV FROM dbo.CHI_TIET_HOA_HONG
WHERE Nam = 2026 AND Thang = 10 GROUP BY MaNV HAVING COUNT(DISTINCT MaCN) > 1 ORDER BY MaNV;

SELECT * FROM dbo.BANG_LUONG_THANG WHERE MaNV = @MaNV AND Nam = 2026 AND Thang = 10;
SELECT * FROM dbo.CHI_TIET_HOA_HONG WHERE MaNV = @MaNV AND Nam = 2026 AND Thang = 10 ORDER BY MaCN;
SELECT NgayBatDau, NgayKetThuc, MaCN FROM dbo.LICH_SU_CONG_TAC WHERE MaNV = @MaNV ORDER BY NgayBatDau;
GO

-- NS3e. Thang co DOI CHINH SACH hoa hong giua thang (3/2026: HH02 -> HH03 ngay 15/3)
EXEC dbo.sp_TinhLuongThang @Thang = 3, @Nam = 2026, @InKetQua = 1;
SELECT TOP (10) MaNV, MaCN, MaChinhSach, SoBuoi, DonGia, ThanhTien
FROM dbo.CHI_TIET_HOA_HONG
WHERE Nam = 2026 AND Thang = 3 AND MaNV IN (
    SELECT TOP (3) MaNV FROM dbo.CHI_TIET_HOA_HONG
    WHERE Nam = 2026 AND Thang = 3 GROUP BY MaNV HAVING COUNT(DISTINCT MaChinhSach) > 1 ORDER BY MaNV)
ORDER BY MaNV, MaChinhSach;
GO

-- NS3f. Tra phieu luong 1 NV qua 24 thang (PK seek)
SET STATISTICS IO ON; SET STATISTICS TIME ON;
SELECT Nam, Thang, LuongCoBan, TongHoaHong, TongThucLanh
FROM dbo.BANG_LUONG_THANG WHERE MaNV = 'NV00001' ORDER BY Nam, Thang;
SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO


/* =====================================================================
   NS4. DIEU CHINH LUONG CO BAN  (ghi, rat thap)
   ===================================================================== */
DECLARE @MaNV VARCHAR(10), @Luong DECIMAL(18,2), @LuongMoi DECIMAL(18,2);
SELECT TOP (1) @MaNV = MaNV, @Luong = LuongCoBan, @LuongMoi = LuongCoBan + 1000000 FROM dbo.NHAN_VIEN
WHERE TrangThai = 'Dang lam' ORDER BY MaNV;

BEGIN TRAN;
    SELECT MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc FROM dbo.LICH_SU_LUONG WHERE MaNV = @MaNV ORDER BY NgayHieuLuc;
    EXEC dbo.sp_CapNhatLuong @MaNV = @MaNV, @MucLuongMoi = @LuongMoi, @NgayHieuLuc = '2026-12-01';
    SELECT MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc FROM dbo.LICH_SU_LUONG WHERE MaNV = @MaNV ORDER BY NgayHieuLuc;
    SELECT MaNV, LuongCoBan FROM dbo.NHAN_VIEN WHERE MaNV = @MaNV;
ROLLBACK;

-- Truong hop phai bi tu choi
BEGIN TRAN;
BEGIN TRY
    EXEC dbo.sp_CapNhatLuong @MaNV, @LuongMoi, '2020-01-01';
    PRINT N'(1) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(1) OK - loi nhu mong doi: ' + ERROR_MESSAGE(); END CATCH
IF @@TRANCOUNT > 0 ROLLBACK;

BEGIN TRAN;
BEGIN TRY
    EXEC dbo.sp_CapNhatLuong @MaNV, -5, '2026-12-01';
    PRINT N'(2) SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'(2) OK - loi nhu mong doi: ' + ERROR_MESSAGE(); END CATCH
IF @@TRANCOUNT > 0 ROLLBACK;
GO

-- Trigger chong chong lan thoi gian hieu luc cua LICH_SU_LUONG
DECLARE @MaNV VARCHAR(10), @ND DATE;
SELECT TOP (1) @MaNV = MaNV, @ND = NgayHieuLuc FROM dbo.LICH_SU_LUONG
WHERE NgayHetHieuLuc IS NOT NULL ORDER BY MaNV, NgayHieuLuc;
BEGIN TRY
    INSERT dbo.LICH_SU_LUONG (MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc)
    VALUES (@MaNV, DATEADD(DAY, 1, @ND), 9999999, DATEADD(DAY, 2, @ND));
    PRINT N'SAI: le ra phai loi';
END TRY
BEGIN CATCH PRINT N'OK - trigger chan: ' + ERROR_MESSAGE(); END CATCH
GO


/* =====================================================================
   NS5. DANH SACH NHAN VIEN THEO CHI NHANH / CHUC VU  (doc, trung binh)
   ===================================================================== */
SET STATISTICS IO ON; SET STATISTICS TIME ON;

-- TRUOC: bo index
DROP INDEX IF EXISTS IX_NV_MACN_CHUCVU ON dbo.NHAN_VIEN;
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== TRUOC: khong index (scan clustered PK) ===';
SELECT MaNV, HoTen, SDT, TrangThai FROM dbo.NHAN_VIEN
WHERE MaCN = 'CN05' AND ChucVu = 'PT' AND TrangThai = 'Dang lam';

-- SAU: tao index
CREATE INDEX IX_NV_MACN_CHUCVU ON dbo.NHAN_VIEN (MaCN, ChucVu) INCLUDE (HoTen, SDT, TrangThai);
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== SAU: IX_NV_MACN_CHUCVU (index seek, covering) ===';
SELECT MaNV, HoTen, SDT, TrangThai FROM dbo.NHAN_VIEN
WHERE MaCN = 'CN05' AND ChucVu = 'PT' AND TrangThai = 'Dang lam';

-- Thong ke so luong theo chi nhanh / chuc vu
PRINT N'=== Thong ke theo chi nhanh va chuc vu ===';
SELECT MaCN, ChucVu, COUNT(*) AS SoNV FROM dbo.NHAN_VIEN
WHERE TrangThai = 'Dang lam' GROUP BY MaCN, ChucVu ORDER BY MaCN, ChucVu;

SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO


/* =====================================================================
   NS6. BAO CAO HOA HONG PT THEO CHI NHANH / KY  (doc, thap - cuoi thang)
   ===================================================================== */
SET STATISTICS IO ON; SET STATISTICS TIME ON;

DROP INDEX IF EXISTS IX_CTHH_KY_CN ON dbo.CHI_TIET_HOA_HONG;
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== TRUOC: khong index (scan clustered PK) ===';
SELECT MaCN, COUNT(DISTINCT MaNV) AS SoPT, SUM(SoBuoi) AS TongBuoi, SUM(ThanhTien) AS TongHoaHong
FROM dbo.CHI_TIET_HOA_HONG
WHERE Nam = 2026 AND Thang = 10
GROUP BY MaCN ORDER BY MaCN;

CREATE INDEX IX_CTHH_KY_CN ON dbo.CHI_TIET_HOA_HONG (Nam, Thang, MaCN) INCLUDE (MaNV, SoBuoi, ThanhTien);
CHECKPOINT; DBCC DROPCLEANBUFFERS;
PRINT N'=== SAU: IX_CTHH_KY_CN (index seek, covering) ===';
SELECT MaCN, COUNT(DISTINCT MaNV) AS SoPT, SUM(SoBuoi) AS TongBuoi, SUM(ThanhTien) AS TongHoaHong
FROM dbo.CHI_TIET_HOA_HONG
WHERE Nam = 2026 AND Thang = 10
GROUP BY MaCN ORDER BY MaCN;

SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO

-- Bao cao tong luong theo ky (IX_BLT_NAM_THANG)
SET STATISTICS IO ON; SET STATISTICS TIME ON;
SELECT COUNT(*) AS SoNV, SUM(TongHoaHong) AS TongHoaHong, SUM(TongThucLanh) AS TongChiLuong
FROM dbo.BANG_LUONG_THANG WHERE Nam = 2026 AND Thang = 10;
SET STATISTICS IO OFF; SET STATISTICS TIME OFF;
GO


/* =====================================================================
   THU 2 PHIEN (THU CONG): 2 giao dich cung dieu chuyen 1 NV
   Mo 2 cua so query (2 session).
   -- Session 1 (chay truoc, giu khoa 15 giay):
        USE FitLifeHub;
        BEGIN TRAN;
        SELECT MaNV FROM dbo.NHAN_VIEN WITH (UPDLOCK, HOLDLOCK) WHERE MaNV = 'NV00001';
        WAITFOR DELAY '00:00:15';
        ROLLBACK;
   -- Session 2 (chay NGAY SAU KHI session 1 bat dau):
        USE FitLifeHub;
        EXEC dbo.sp_DieuChuyenNhanVien 'NV00001', 'CN02', 'PT', '2026-12-01';
        -> session 2 bi CHO den khi session 1 ket thuc (chup man hinh trang thai "Executing"),
           chung to cac giao dich dieu chuyen cung 1 NV duoc tuan tu hoa.
        (nho ROLLBACK/khoi phuc du lieu sau khi thu)
   ===================================================================== */

/* DON DEP sau khi xong cac thi nghiem */
-- DROP TABLE IF EXISTS dbo.LSCT_HEAP;
