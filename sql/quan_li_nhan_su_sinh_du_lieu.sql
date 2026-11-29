/* =====================================================================
   FITLIFE HUB - PHAN HE NHAN SU
   File 02: Sinh du lieu gia lap quy mo lon (>= 70.000 dong cho cac bang chinh)
   Chay SAU file 01. Thuan T-SQL, khong can cong cu ngoai.

   Dac diem:
   - Du lieu XAC DINH (dung CHECKSUM(n, seed)), chay lai cho ket qua giong het
     -> so lieu trong bao cao tai lap duoc.
   - Dung dung thu tu khoa ngoai:
     CHI_NHANH -> HOA_HONG_PT -> NHAN_VIEN -> LICH_SU_CONG_TAC -> LICH_SU_LUONG
     -> LICH_HEN_PT -> (sp_TinhLuongThang) BANG_LUONG_THANG -> CHI_TIET_HOA_HONG
   - Trigger chong lan bi tat khi nap hang loat, bat lai ngay sau do
     va kiem tra chong lan bang truy van doc lap.

   Quy mo mac dinh (@SoNV = 10000) cho ket qua xap xi:
     NHAN_VIEN ~ 10.000 | LICH_SU_CONG_TAC ~ 80.000 | LICH_SU_LUONG ~ 20.000
     LICH_HEN_PT ~ 300.000 | BANG_LUONG_THANG ~ 150.000+ | CHI_TIET_HOA_HONG ~ 80.000+
   10.000 NV la GIA LAP de kiem chung index (thuc te 12 chi nhanh chi vai tram NV);
   hay ghi ro dieu nay trong bao cao.
   Thoi gian chay: khoang 1-3 phut tuy may. @SoNV nho hon 8000 co the lam
   mot so bang duoi 70.000 dong.
   ===================================================================== */
USE FitLifeHub;
GO
SET NOCOUNT ON;

-- ---------------- THAM SO ----------------
DECLARE @SoNV          INT  = 10000;          -- toi da 99999 (MaNV 5 chu so)
DECLARE @SoThang       INT  = 24;             -- so ky luong can tinh
DECLARE @ThangDau      DATE = '2024-11-01';   -- ky luong dau tien (2024-11 .. 2026-10)
DECLARE @BuoiMoiThang  INT  = 3;              -- so lich hen PT toi da / PT / thang (truoc khi loc)
DECLARE @HomNay        DATE = '2026-11-28';
DECLARE @XoaLichHenCu  BIT  = 1;              -- 1: xoa toan bo LICH_HEN_PT truoc khi nap
                                              -- (dat 0 neu dang dung bang that cua nhom khac)
DECLARE @t0 DATETIME2 = SYSDATETIME();

BEGIN TRY
    DROP TABLE IF EXISTS #N, #NV, #P, #LSCT, #LSL, #S0;

    -- ---------------- 1. DON DU LIEU CU ----------------
    IF @XoaLichHenCu = 1 DELETE FROM dbo.LICH_HEN_PT;
    DELETE FROM dbo.CHI_TIET_HOA_HONG;
    DELETE FROM dbo.BANG_LUONG_THANG;
    DELETE FROM dbo.LICH_SU_LUONG;
    DELETE FROM dbo.LICH_SU_CONG_TAC;
    DELETE FROM dbo.NHAN_VIEN;
    DELETE FROM dbo.HOA_HONG_PT;
    DELETE FROM dbo.CHI_NHANH;

    DISABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
    DISABLE TRIGGER dbo.trg_LSL_ChongLan  ON dbo.LICH_SU_LUONG;
    DISABLE TRIGGER dbo.trg_HHPT_ChongLan ON dbo.HOA_HONG_PT;

    -- ---------------- 2. CHI_NHANH (12) ----------------
    INSERT dbo.CHI_NHANH (MaCN, TenCN, DiaChi, SDT, GioMoCua, GioDongCua) VALUES
    ('CN01', N'FitLife Quan 1',      N'12 Nguyen Hue, Q1, TP.HCM',          '02810000001', '05:30', '22:30'),
    ('CN02', N'FitLife Quan 3',      N'45 Vo Van Tan, Q3, TP.HCM',          '02810000002', '05:30', '22:30'),
    ('CN03', N'FitLife Thu Duc',     N'88 Vo Van Ngan, Thu Duc, TP.HCM',    '02810000003', '05:30', '22:00'),
    ('CN04', N'FitLife Cau Giay',    N'25 Tran Thai Tong, Cau Giay, Ha Noi','02410000004', '05:30', '22:00'),
    ('CN05', N'FitLife Dong Da',     N'60 Chua Boc, Dong Da, Ha Noi',       '02410000005', '05:30', '22:00'),
    ('CN06', N'FitLife Ha Dong',     N'10 Quang Trung, Ha Dong, Ha Noi',    '02410000006', '06:00', '22:00'),
    ('CN07', N'FitLife Hai Chau',    N'100 Bach Dang, Hai Chau, Da Nang',   '02360000007', '05:30', '22:00'),
    ('CN08', N'FitLife Ninh Kieu',   N'30 Hoa Binh, Ninh Kieu, Can Tho',    '02920000008', '06:00', '21:30'),
    ('CN09', N'FitLife Hai Phong',   N'15 Le Hong Phong, Hai Phong',        '02250000009', '06:00', '21:30'),
    ('CN10', N'FitLife Nha Trang',   N'70 Tran Phu, Nha Trang',             '02580000010', '06:00', '21:30'),
    ('CN11', N'FitLife Hue',         N'22 Le Loi, TP Hue',                  '02340000011', '06:00', '21:00'),
    ('CN12', N'FitLife Bien Hoa',    N'05 Pham Van Thuan, Bien Hoa',        '02510000012', '06:00', '21:30');

    -- ---------------- 3. HOA_HONG_PT (3 phien ban, doi chinh sach GIUA THANG 3/2026) ----------------
    INSERT dbo.HOA_HONG_PT (MaChinhSach, MucHoaHongBuoi, NgayHieuLuc, NgayHetHieuLuc) VALUES
    ('HH01', 150000, '2024-01-01', '2025-06-30'),
    ('HH02', 180000, '2025-07-01', '2026-03-14'),
    ('HH03', 200000, '2026-03-15', NULL);

    -- ---------------- 4. So nguyen 1..N ----------------
    SELECT TOP (CASE WHEN @SoNV > 100 THEN @SoNV ELSE 100 END)
           CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS INT) AS n
    INTO #N
    FROM sys.all_objects a CROSS JOIN sys.all_objects b;

    -- ---------------- 5. Nhan vien tam: ngay vao lam, ngay nghi, so giai doan ----------------
    SELECT a.n, a.MaNV, a.ChucVu, a.NgayVaoLam, b.NgayNghi,
           DATEDIFF(DAY, a.NgayVaoLam, c.NgayCuoi)               AS S,
           6 + (CHECKSUM(a.n, 3) & 0x7FFFFFFF) % 5               AS k      -- 6..10 giai doan cong tac
    INTO #NV
    FROM (SELECT n,
                 'NV' + RIGHT('00000' + CAST(n AS VARCHAR(5)), 5) AS MaNV,
                 CASE WHEN n % 20 < 12 THEN 'PT'                       -- 60% PT
                      WHEN n % 20 < 16 THEN 'Le tan'                   -- 20%
                      WHEN n % 20 = 16 THEN 'Quan ly chi nhanh'        -- 5%
                      ELSE 'Nhan vien ban hang' END AS ChucVu,         -- 15%
                 DATEADD(DAY, (CHECKSUM(n, 1) & 0x7FFFFFFF) % 1857, CAST('2021-01-01' AS DATE)) AS NgayVaoLam
          FROM #N WHERE n <= @SoNV) a
    CROSS APPLY (SELECT CASE WHEN a.n % 7 = 0                          -- ~14% da nghi viec
                             THEN CASE WHEN DATEADD(DAY, 300 + (CHECKSUM(a.n, 2) & 0x7FFFFFFF) % 900, a.NgayVaoLam) > '2026-10-31'
                                       THEN CAST('2026-10-31' AS DATE)
                                       ELSE DATEADD(DAY, 300 + (CHECKSUM(a.n, 2) & 0x7FFFFFFF) % 900, a.NgayVaoLam) END
                        END AS NgayNghi) b
    CROSS APPLY (SELECT ISNULL(b.NgayNghi, @HomNay) AS NgayCuoi) c;

    -- ---------------- 6. Lich su cong tac (giai doan gan nhau, chi nhanh luon khac giai doan truoc) ----------------
    SELECT p.MaNV, p.i, p.k, p.ChucVu, p.MaCN, p.NgayBatDau,
           CASE WHEN LEAD(p.NgayBatDau) OVER (PARTITION BY p.MaNV ORDER BY p.i) IS NOT NULL
                THEN DATEADD(DAY, -1, LEAD(p.NgayBatDau) OVER (PARTITION BY p.MaNV ORDER BY p.i))
                ELSE p.NgayNghi END AS NgayKetThuc
    INTO #LSCT
    FROM (SELECT v.MaNV, v.NgayNghi, v.ChucVu, v.k, g.i,
                 'CN' + RIGHT('0' + CAST(((v.n + g.i * 5 - 1) % 12) + 1 AS VARCHAR(2)), 2) AS MaCN,
                 DATEADD(DAY,
                         CASE WHEN g.i = 1 THEN 0
                              ELSE (v.S / v.k) * (g.i - 1)
                                   + (CHECKSUM(v.n, 100 + g.i) & 0x7FFFFFFF) % ((v.S / v.k) / 2) END,
                         v.NgayVaoLam) AS NgayBatDau
          FROM #NV v
          JOIN (VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10)) g(i) ON g.i <= v.k) p;

    -- ---------------- 7. Lich su luong (1..3 muc, moi lan tang 10%) ----------------
    SELECT q.MaNV, q.j, q.ks, q.NgayHieuLuc, q.MucLuong,
           CASE WHEN LEAD(q.NgayHieuLuc) OVER (PARTITION BY q.MaNV ORDER BY q.j) IS NOT NULL
                THEN DATEADD(DAY, -1, LEAD(q.NgayHieuLuc) OVER (PARTITION BY q.MaNV ORDER BY q.j))
                ELSE q.NgayNghi END AS NgayHetHieuLuc
    INTO #LSL
    FROM (SELECT v.MaNV, v.NgayNghi, g.j, z.ks,
                 DATEADD(DAY,
                         CASE WHEN g.j = 1 THEN 0
                              ELSE (v.S / z.ks) * (g.j - 1)
                                   + (CHECKSUM(v.n, 200 + g.j) & 0x7FFFFFFF) % ((v.S / z.ks) / 2) END,
                         v.NgayVaoLam) AS NgayHieuLuc,
                 CAST(( CASE v.ChucVu WHEN 'PT' THEN 8000000
                                      WHEN 'Le tan' THEN 7000000
                                      WHEN 'Quan ly chi nhanh' THEN 18000000
                                      ELSE 7500000 END
                        + 500000 * (v.n % 8) ) * (9 + g.j) / 10 AS DECIMAL(18,2)) AS MucLuong
          FROM #NV v
          CROSS APPLY (SELECT 1 + (CHECKSUM(v.n, 4) & 0x7FFFFFFF) % 3 AS ks) z
          JOIN (VALUES (1),(2),(3)) g(j) ON g.j <= z.ks) q;

    -- ---------------- 8. Nap NHAN_VIEN (MaCN/ChucVu/Luong = giai doan cuoi cung) ----------------
    INSERT dbo.NHAN_VIEN (MaNV, MaCN, HoTen, SDT, ChucVu, LuongCoBan, NgayVaoLam, TrangThai)
    SELECT v.MaNV, lc.MaCN,
           CHOOSE(1 + (CHECKSUM(v.n, 5) & 0x7FFFFFFF) % 10,
                  N'Nguyen', N'Tran', N'Le', N'Pham', N'Hoang', N'Huynh', N'Vo', N'Dang', N'Bui', N'Do')
           + N' ' +
           CHOOSE(1 + (CHECKSUM(v.n, 6) & 0x7FFFFFFF) % 4, N'Van', N'Thi', N'Minh', N'Quoc')
           + N' ' +
           CHOOSE(1 + (CHECKSUM(v.n, 7) & 0x7FFFFFFF) % 10,
                  N'An', N'Binh', N'Cuong', N'Dung', N'Hanh', N'Khoa', N'Lan', N'Nam', N'Phuc', N'Quynh'),
           '09' + RIGHT('00000000' + CAST(v.n AS VARCHAR(8)), 8),
           v.ChucVu, ll.MucLuong, v.NgayVaoLam,
           CASE WHEN v.NgayNghi IS NULL THEN 'Dang lam' ELSE 'Nghi viec' END
    FROM #NV v
    JOIN #LSCT lc ON lc.MaNV = v.MaNV AND lc.i = v.k
    JOIN #LSL  ll ON ll.MaNV = v.MaNV AND ll.j = ll.ks;

    INSERT dbo.LICH_SU_CONG_TAC (MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc)
    SELECT MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc FROM #LSCT;

    INSERT dbo.LICH_SU_LUONG (MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc)
    SELECT MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc FROM #LSL;

    -- ---------------- 9. Bat lai trigger + kiem tra chong lan doc lap ----------------
    ENABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
    ENABLE TRIGGER dbo.trg_LSL_ChongLan  ON dbo.LICH_SU_LUONG;
    ENABLE TRIGGER dbo.trg_HHPT_ChongLan ON dbo.HOA_HONG_PT;

    DECLARE @ChongLanCT INT, @ChongLanLuong INT;
    SELECT @ChongLanCT = COUNT(*)
    FROM dbo.LICH_SU_CONG_TAC a
    JOIN dbo.LICH_SU_CONG_TAC b ON a.MaNV = b.MaNV AND a.NgayBatDau < b.NgayBatDau
    WHERE ISNULL(a.NgayKetThuc, '9999-12-31') >= b.NgayBatDau;
    SELECT @ChongLanLuong = COUNT(*)
    FROM dbo.LICH_SU_LUONG a
    JOIN dbo.LICH_SU_LUONG b ON a.MaNV = b.MaNV AND a.NgayHieuLuc < b.NgayHieuLuc
    WHERE ISNULL(a.NgayHetHieuLuc, '9999-12-31') >= b.NgayHieuLuc;
    IF @ChongLanCT > 0 OR @ChongLanLuong > 0
        THROW 50090, N'Du lieu sinh ra bi chong lan khoang thoi gian - kiem tra lai script.', 1;

    -- ---------------- 10. Sinh LICH_HEN_PT (buoi tap) ----------------
    -- Moi PT x moi thang x @BuoiMoiThang ung vien; chi giu ung vien roi vao thoi gian dang
    -- cong tac, va chi nhanh (MaCN) = chi nhanh PT thuoc ve tai ngay do.
    -- 85% 'Da hoan thanh', 15% 'Huy'.
    SELECT x.MaPT, x.NgayGio, ct.MaCN, x.MaHV, x.TrangThai
    INTO #S0
    FROM (SELECT v.MaNV AS MaPT,
                 DATEADD(HOUR,
                         6 + (CHECKSUM(v.n, m.n * 10 + j.n, 9) & 0x7FFFFFFF) % 16,
                         CAST(DATEADD(DAY,
                                      (CHECKSUM(v.n, m.n * 10 + j.n, 8) & 0x7FFFFFFF)
                                        % DAY(EOMONTH(DATEADD(MONTH, m.n - 1, @ThangDau))),
                                      DATEADD(MONTH, m.n - 1, @ThangDau)) AS DATETIME2(0))) AS NgayGio,
                 'HV' + RIGHT('00000' + CAST(1 + (CHECKSUM(v.n, m.n * 10 + j.n, 10) & 0x7FFFFFFF) % 50000 AS VARCHAR(5)), 5) AS MaHV,
                 CASE WHEN (CHECKSUM(v.n, m.n * 10 + j.n, 11) & 0x7FFFFFFF) % 100 < 85
                      THEN 'Da hoan thanh' ELSE 'Huy' END AS TrangThai
          FROM #NV v
          JOIN #N m ON m.n <= @SoThang
          JOIN #N j ON j.n <= @BuoiMoiThang
          WHERE v.ChucVu = 'PT') x
    JOIN dbo.LICH_SU_CONG_TAC ct
      ON ct.MaNV = x.MaPT
     AND CAST(x.NgayGio AS DATE) >= ct.NgayBatDau
     AND (ct.NgayKetThuc IS NULL OR CAST(x.NgayGio AS DATE) <= ct.NgayKetThuc);

    -- Loai trung (cung PT, cung gio) de khong vi pham rang buoc chong overbooking
    INSERT dbo.LICH_HEN_PT (MaHV, MaPT, MaCN, NgayGio, TrangThai)
    SELECT MaHV, MaPT, MaCN, NgayGio, TrangThai
    FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY MaPT, NgayGio ORDER BY MaHV) AS rn FROM #S0) t
    WHERE rn = 1;

    -- ---------------- 11. Tinh bang luong + hoa hong cho tung ky ----------------
    DECLARE @m INT = 0, @d DATE, @th TINYINT, @na SMALLINT;
    WHILE @m < @SoThang
    BEGIN
        SET @d  = DATEADD(MONTH, @m, @ThangDau);
        SET @th = MONTH(@d);
        SET @na = YEAR(@d);
        EXEC dbo.sp_TinhLuongThang @Thang = @th, @Nam = @na, @InKetQua = 0;
        SET @m += 1;
    END

    -- ---------------- 12. Cap nhat thong ke ----------------
    UPDATE STATISTICS dbo.NHAN_VIEN WITH FULLSCAN;
    UPDATE STATISTICS dbo.LICH_SU_CONG_TAC WITH FULLSCAN;
    UPDATE STATISTICS dbo.LICH_SU_LUONG WITH FULLSCAN;
    UPDATE STATISTICS dbo.LICH_HEN_PT WITH FULLSCAN;
    UPDATE STATISTICS dbo.BANG_LUONG_THANG WITH FULLSCAN;
    UPDATE STATISTICS dbo.CHI_TIET_HOA_HONG WITH FULLSCAN;

    PRINT N'Hoan tat sau ' + CAST(DATEDIFF(SECOND, @t0, SYSDATETIME()) AS NVARCHAR(10)) + N' giay.';
END TRY
BEGIN CATCH
    -- Dam bao trigger luon duoc bat lai du script loi giua chung
    ENABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
    ENABLE TRIGGER dbo.trg_LSL_ChongLan  ON dbo.LICH_SU_LUONG;
    ENABLE TRIGGER dbo.trg_HHPT_ChongLan ON dbo.HOA_HONG_PT;
    THROW;
END CATCH;
GO

-- ---------------- 13. THONG KE SO DONG (chup hinh dua vao bao cao) ----------------
SELECT 'CHI_NHANH' AS Bang, COUNT(*) AS SoDong FROM dbo.CHI_NHANH
UNION ALL SELECT 'HOA_HONG_PT',        COUNT(*) FROM dbo.HOA_HONG_PT
UNION ALL SELECT 'NHAN_VIEN',          COUNT(*) FROM dbo.NHAN_VIEN
UNION ALL SELECT 'LICH_SU_CONG_TAC',   COUNT(*) FROM dbo.LICH_SU_CONG_TAC
UNION ALL SELECT 'LICH_SU_LUONG',      COUNT(*) FROM dbo.LICH_SU_LUONG
UNION ALL SELECT 'LICH_HEN_PT',        COUNT(*) FROM dbo.LICH_HEN_PT
UNION ALL SELECT 'BANG_LUONG_THANG',   COUNT(*) FROM dbo.BANG_LUONG_THANG
UNION ALL SELECT 'CHI_TIET_HOA_HONG',  COUNT(*) FROM dbo.CHI_TIET_HOA_HONG;

-- Kiem tra khoa ngoai "mo coi" (ket qua mong doi: toan bo = 0)
SELECT 'NV -> CHI_NHANH' AS KiemTra, COUNT(*) AS SoDongLoi
FROM dbo.NHAN_VIEN nv LEFT JOIN dbo.CHI_NHANH cn ON cn.MaCN = nv.MaCN WHERE cn.MaCN IS NULL
UNION ALL
SELECT 'LSCT -> NHAN_VIEN', COUNT(*)
FROM dbo.LICH_SU_CONG_TAC l LEFT JOIN dbo.NHAN_VIEN nv ON nv.MaNV = l.MaNV WHERE nv.MaNV IS NULL
UNION ALL
SELECT 'LSL -> NHAN_VIEN', COUNT(*)
FROM dbo.LICH_SU_LUONG l LEFT JOIN dbo.NHAN_VIEN nv ON nv.MaNV = l.MaNV WHERE nv.MaNV IS NULL
UNION ALL
SELECT 'CTHH -> BANG_LUONG', COUNT(*)
FROM dbo.CHI_TIET_HOA_HONG c
LEFT JOIN dbo.BANG_LUONG_THANG b ON b.MaNV = c.MaNV AND b.Thang = c.Thang AND b.Nam = c.Nam
WHERE b.MaNV IS NULL
UNION ALL
SELECT 'LICH_HEN_PT -> NHAN_VIEN', COUNT(*)
FROM dbo.LICH_HEN_PT h LEFT JOIN dbo.NHAN_VIEN nv ON nv.MaNV = h.MaPT WHERE nv.MaNV IS NULL;
GO
