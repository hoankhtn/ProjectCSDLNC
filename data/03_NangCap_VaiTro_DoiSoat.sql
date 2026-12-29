/* ============================================================================
   03_NangCap_VaiTro_DoiSoat.sql
   Nang cap CSDL FitLifeHub de hop nhat day du voi:
   - ERD & chuyen biet hoa NHAN_VIEN (BanGiamDoc, QuanLyCN, LeTan, BanHang, PT, HoiVien)
   - Van de 4 (Bao cao GD2): NHAT_KY_DOI_SOAT + sp_DoiSoatDem + 1 diem = 100.000 VND
     + cap nhat gia tang TongChiTieuNam, DiemLoyalty, MaHang + chong cong diem trung
   - Goi y truy van Cap Chi nhanh: DANH_GIA_PT (diem danh gia HLV),
     CHI_TIET_HOA_DON_SP + sp_BanSanPham (ban san pham ban le & top ban chay)
   Chay SAU DATA.sql va 02_TaiKhoan_NhatKy.sql. An toan khi chay lai nhieu lan.
   ============================================================================ */
USE FitLifeHub;
GO
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
GO

/* 1. Cap nhat vai tro TAI_KHOAN theo ERD + 2 cap Cong ty / Chi nhanh */
IF OBJECT_ID(N'dbo.TAI_KHOAN', N'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_TK_VaiTro')
        ALTER TABLE dbo.TAI_KHOAN DROP CONSTRAINT CK_TK_VaiTro;
    IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_TK_LienKet')
        ALTER TABLE dbo.TAI_KHOAN DROP CONSTRAINT CK_TK_LienKet;
    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_TK_MaNV' AND object_id = OBJECT_ID(N'dbo.TAI_KHOAN'))
        DROP INDEX UX_TK_MaNV ON dbo.TAI_KHOAN;

    UPDATE dbo.TAI_KHOAN SET VaiTro = 'BanGiamDoc' WHERE VaiTro = 'QuanLy';

    ALTER TABLE dbo.TAI_KHOAN WITH CHECK ADD CONSTRAINT CK_TK_VaiTro
        CHECK (VaiTro IN ('BanGiamDoc', 'QuanLyCN', 'LeTan', 'BanHang', 'PT', 'HoiVien'));

    ALTER TABLE dbo.TAI_KHOAN WITH CHECK ADD CONSTRAINT CK_TK_LienKet CHECK (
        (VaiTro IN ('QuanLyCN', 'LeTan', 'BanHang', 'PT') AND MaNV IS NOT NULL AND MaHV IS NULL) OR
        (VaiTro = 'HoiVien' AND MaHV IS NOT NULL AND MaNV IS NULL) OR
        (VaiTro = 'BanGiamDoc' AND MaHV IS NULL)
    );

    CREATE UNIQUE INDEX UX_TK_MaNV ON dbo.TAI_KHOAN(MaNV) WHERE MaNV IS NOT NULL;
END
GO

/* 2. Chong cong diem 2 lan cho cung hoa don (Van de 4 - GD2 muc 4.4c) */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_LSDiem_MaHD_NotNull' AND object_id = OBJECT_ID(N'dbo.LICH_SU_DIEM'))
BEGIN
    -- Chi tao unique filtered index neu du lieu cu khong trung MaHD
    IF NOT EXISTS (
        SELECT MaHD FROM dbo.LICH_SU_DIEM WHERE MaHD IS NOT NULL GROUP BY MaHD HAVING COUNT(*) > 1
    )
    BEGIN
        CREATE UNIQUE INDEX UX_LSDiem_MaHD_NotNull
        ON dbo.LICH_SU_DIEM(MaHD) WHERE MaHD IS NOT NULL;
    END
END
GO

/* Index ho tro doi soat dem & tra cuu lich su diem */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_HD_MaHV' AND object_id = OBJECT_ID(N'dbo.HOA_DON'))
    CREATE INDEX IX_HD_MaHV ON dbo.HOA_DON(MaHV, NgayLap) INCLUDE (TongTien);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LSD_MaHV' AND object_id = OBJECT_ID(N'dbo.LICH_SU_DIEM'))
    CREATE INDEX IX_LSD_MaHV ON dbo.LICH_SU_DIEM(MaHV, ThoiDiem DESC) INCLUDE (DiemCong, MaHD);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_HV_MaHang' AND object_id = OBJECT_ID(N'dbo.HOI_VIEN'))
    CREATE INDEX IX_HV_MaHang ON dbo.HOI_VIEN(MaHang) INCLUDE (TongChiTieuNam, DiemLoyalty);
GO

/* 3. Bang NHAT_KY_DOI_SOAT (Van de 4 - GD2 muc 4.4d) */
IF OBJECT_ID(N'dbo.NHAT_KY_DOI_SOAT', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.NHAT_KY_DOI_SOAT
    (
        MaDoiSoat        BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_NHAT_KY_DOI_SOAT PRIMARY KEY,
        ThoiDiem         DATETIME2(0)  NOT NULL CONSTRAINT DF_NKDS_TG DEFAULT (SYSDATETIME()),
        MaHV             INT           NOT NULL,
        ChiTieuCu        DECIMAL(18,2) NOT NULL,
        ChiTieuMoi       DECIMAL(18,2) NOT NULL,
        DiemCu           INT           NOT NULL,
        DiemMoi          INT           NOT NULL,
        MaHangCu         INT           NULL,
        MaHangMoi        INT           NULL,
        GhiChu           NVARCHAR(255) NULL,
        CONSTRAINT FK_NKDS_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV)
    );
    CREATE INDEX IX_NKDS_ThoiDiem ON dbo.NHAT_KY_DOI_SOAT(ThoiDiem DESC);
END
GO

/* 4. Bang CHI_TIET_HOA_DON_SP de ban & thong ke san pham ban le tai chi nhanh */
IF OBJECT_ID(N'dbo.CHI_TIET_HOA_DON_SP', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CHI_TIET_HOA_DON_SP
    (
        MaHD      INT           NOT NULL,
        MaSP      INT           NOT NULL,
        SoLuong   INT           NOT NULL,
        DonGia    DECIMAL(18,2) NOT NULL,
        GiamGia   DECIMAL(18,2) NOT NULL CONSTRAINT DF_CTHDSP_GiamGia DEFAULT (0),
        TongTien  DECIMAL(18,2) NOT NULL,
        CONSTRAINT PK_CHI_TIET_HOA_DON_SP PRIMARY KEY (MaHD, MaSP),
        CONSTRAINT FK_CTHDSP_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
        CONSTRAINT FK_CTHDSP_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
        CONSTRAINT CK_CTHDSP_SL CHECK (SoLuong > 0),
        CONSTRAINT CK_CTHDSP_Tien CHECK (DonGia >= 0 AND GiamGia >= 0 AND TongTien >= 0)
    );
END
GO

/* 5. Bang DANH_GIA_PT (diem danh gia tu hoi vien cho buoi tap da hoan thanh) */
IF OBJECT_ID(N'dbo.DANH_GIA_PT', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.DANH_GIA_PT
    (
        MaLH       INT           NOT NULL CONSTRAINT PK_DANH_GIA_PT PRIMARY KEY,
        MaHV       INT           NOT NULL,
        MaPT       INT           NOT NULL,
        SoSao      TINYINT       NOT NULL,
        NhanXet    NVARCHAR(500) NULL,
        NgayDanhGia DATETIME2(0) NOT NULL CONSTRAINT DF_DGPT_Ngay DEFAULT (SYSDATETIME()),
        CONSTRAINT FK_DGPT_LH FOREIGN KEY (MaLH) REFERENCES dbo.LICH_HEN_PT(MaLH),
        CONSTRAINT FK_DGPT_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
        CONSTRAINT FK_DGPT_PT FOREIGN KEY (MaPT) REFERENCES dbo.NHAN_VIEN(MaNV),
        CONSTRAINT CK_DGPT_Sao CHECK (SoSao BETWEEN 1 AND 5)
    );
    CREATE INDEX IX_DGPT_PT ON dbo.DANH_GIA_PT(MaPT, NgayDanhGia DESC) INCLUDE (SoSao);
END
GO

/* 6. Cap nhat sp_ThanhToanGoiTap: 1 diem = 100.000 VND + nang hang gia tang (Van de 4) */
CREATE OR ALTER PROCEDURE dbo.sp_ThanhToanGoiTap
    @MaHV INT,
    @MaNV INT,
    @MaCN INT,
    @MaGoi INT,
    @HinhThucThanhToan NVARCHAR(40) = N'Tien mat',
    @GiamGia DECIMAL(18,2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @Gia DECIMAL(18,2), @ThoiHan INT, @SoBuoi INT,
            @Ngay DATE = CONVERT(date, SYSDATETIME()), @MaHVGoi INT,
            @MaHD INT, @Tong DECIMAL(18,2), @Diem INT;
    IF @GiamGia < 0 THROW 51054, N'Giam gia khong hop le.', 1;
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @Gia = GiaTien, @ThoiHan = ThoiHanThang, @SoBuoi = SoBuoiPT
        FROM dbo.GOI_DICH_VU WITH (UPDLOCK, HOLDLOCK)
        WHERE MaGoi = @MaGoi AND TrangThai = N'Dang kinh doanh';
        IF @Gia IS NULL THROW 51050, N'Goi dich vu khong ton tai hoac ngung kinh doanh.', 1;
        IF @GiamGia > @Gia THROW 51054, N'Giam gia khong duoc vuot qua gia goi.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE MaHV=@MaHV)
            THROW 51051, N'Hoi vien khong ton tai.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WHERE MaNV=@MaNV)
            THROW 51052, N'Nhan vien lap hoa don khong hop le.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN=@MaCN)
            THROW 51053, N'Chi nhanh khong ton tai.', 1;

        SET @Tong = @Gia - @GiamGia;
        -- Quy tac do an: 1 diem Loyalty = 100.000 VND
        SET @Diem = CONVERT(INT, FLOOR(@Tong / 100000.0));

        INSERT dbo.HOC_VIEN_GOI_TAP(MaHV, MaGoi, NgayBatDau, NgayHetHan, SoBuoiPTConLai, TrangThai)
        VALUES (@MaHV, @MaGoi, @Ngay, DATEADD(MONTH,@ThoiHan,@Ngay), @SoBuoi, N'ConHieuLuc');
        SET @MaHVGoi = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.HOA_DON(NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan)
        VALUES (SYSDATETIME(), 0, @MaHV, @MaNV, @MaCN, @HinhThucThanhToan);
        SET @MaHD = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.CHI_TIET_HOA_DON(MaHD, MaGoi, MaHVGoi, SoLuong, DonGia, GiamGia, TongTien)
        VALUES (@MaHD, @MaGoi, @MaHVGoi, 1, @Gia, @GiamGia, @Tong);

        -- Cap nhat bang tong hop TH_DOANH_THU_NGAY trong cung transaction
        UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK, SERIALIZABLE)
           SET SoHoaDon = SoHoaDon + 1,
               DoanhThu = DoanhThu + @Tong
         WHERE Ngay = @Ngay AND MaCN = @MaCN;
        IF @@ROWCOUNT = 0
            INSERT dbo.TH_DOANH_THU_NGAY(Ngay, MaCN, SoHoaDon, DoanhThu)
            VALUES (@Ngay, @MaCN, 1, @Tong);

        -- Ghi LICH_SU_DIEM (trigger trg_LICH_SU_DIEM_CongDiem tu cong DiemLoyalty)
        INSERT dbo.LICH_SU_DIEM(ThoiDiem, DiemCong, MaHD, MaHV)
        VALUES (SYSDATETIME(), @Diem, @MaHD, @MaHV);

        -- Cap nhat gia tang TongChiTieuNam va MaHang tren 1 dong HOI_VIEN (khong quet 12 thang)
        UPDATE hv
           SET TongChiTieuNam = hv.TongChiTieuNam + @Tong,
               MaHang = (
                   SELECT TOP (1) h.MaHang
                   FROM dbo.HANG_HOI_VIEN h
                   WHERE h.NguongChiTieuToiThieu <= hv.TongChiTieuNam + @Tong
                   ORDER BY h.NguongChiTieuToiThieu DESC
               )
        FROM dbo.HOI_VIEN hv
        WHERE hv.MaHV = @MaHV;

        COMMIT TRANSACTION;
        SELECT @MaHD AS MaHD, @MaHVGoi AS MaHVGoi, @Tong AS TongTien, @Diem AS DiemCong,
               (SELECT h.TenHang FROM dbo.HOI_VIEN hv LEFT JOIN dbo.HANG_HOI_VIEN h ON h.MaHang = hv.MaHang WHERE hv.MaHV = @MaHV) AS TenHangMoi,
               N'Thanh toan thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* 7. Stored Procedure ban san pham ban le tai chi nhanh */
CREATE OR ALTER PROCEDURE dbo.sp_BanSanPham
    @MaHV INT,
    @MaNV INT,
    @MaCN INT,
    @MaSP INT,
    @SoLuong INT,
    @HinhThucThanhToan NVARCHAR(40) = N'Tien mat',
    @GiamGia DECIMAL(18,2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @Gia DECIMAL(18,2), @Ngay DATE = CONVERT(date, SYSDATETIME()),
            @MaHD INT, @Tong DECIMAL(18,2), @Diem INT;
    IF @SoLuong <= 0 THROW 51063, N'So luong ban phai lon hon 0.', 1;
    IF @GiamGia < 0 THROW 51054, N'Giam gia khong hop le.', 1;
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @Gia = GiaBan FROM dbo.SAN_PHAM WHERE MaSP = @MaSP;
        IF @Gia IS NULL THROW 51060, N'San pham khong ton tai.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE MaHV = @MaHV)
            THROW 51051, N'Hoi vien khong ton tai.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WHERE MaNV = @MaNV)
            THROW 51052, N'Nhan vien lap hoa don khong hop le.', 1;

        SET @Tong = (@Gia * @SoLuong) - @GiamGia;
        IF @Tong < 0 THROW 51054, N'Giam gia khong duoc vuot qua thanh tien.', 1;

        UPDATE dbo.TON_KHO WITH (UPDLOCK, HOLDLOCK)
           SET SoLuongTon = SoLuongTon - @SoLuong
         WHERE MaSP = @MaSP AND MaCN = @MaCN AND SoLuongTon >= @SoLuong;
        IF @@ROWCOUNT = 0 THROW 51062, N'Ton kho tai chi nhanh khong du de ban.', 1;

        SET @Diem = CONVERT(INT, FLOOR(@Tong / 100000.0));
        INSERT dbo.HOA_DON(NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan)
        VALUES (SYSDATETIME(), @Tong, @MaHV, @MaNV, @MaCN, @HinhThucThanhToan);
        SET @MaHD = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.CHI_TIET_HOA_DON_SP(MaHD, MaSP, SoLuong, DonGia, GiamGia, TongTien)
        VALUES (@MaHD, @MaSP, @SoLuong, @Gia, @GiamGia, @Tong);

        UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK, SERIALIZABLE)
           SET SoHoaDon = SoHoaDon + 1,
               DoanhThu = DoanhThu + @Tong
         WHERE Ngay = @Ngay AND MaCN = @MaCN;
        IF @@ROWCOUNT = 0
            INSERT dbo.TH_DOANH_THU_NGAY(Ngay, MaCN, SoHoaDon, DoanhThu)
            VALUES (@Ngay, @MaCN, 1, @Tong);

        INSERT dbo.LICH_SU_DIEM(ThoiDiem, DiemCong, MaHD, MaHV)
        VALUES (SYSDATETIME(), @Diem, @MaHD, @MaHV);

        UPDATE hv
           SET TongChiTieuNam = hv.TongChiTieuNam + @Tong,
               MaHang = (
                   SELECT TOP (1) h.MaHang
                   FROM dbo.HANG_HOI_VIEN h
                   WHERE h.NguongChiTieuToiThieu <= hv.TongChiTieuNam + @Tong
                   ORDER BY h.NguongChiTieuToiThieu DESC
               )
        FROM dbo.HOI_VIEN hv
        WHERE hv.MaHV = @MaHV;

        COMMIT TRANSACTION;
        SELECT @MaHD AS MaHD, @Tong AS TongTien, @Diem AS DiemCong, N'Ban san pham thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* 8. Tac vu doi soat dem sp_DoiSoatDem (Van de 4 - GD2 muc 4.4d) */
CREATE OR ALTER PROCEDURE dbo.sp_DoiSoatDem
    @NgayThamChieu DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @Moc DATE = ISNULL(@NgayThamChieu, CONVERT(date, SYSDATETIME()));
    DECLARE @Tu DATETIME2(0) = CAST(DATEADD(MONTH, -12, @Moc) AS DATETIME2(0));
    DECLARE @Den DATETIME2(0) = DATEADD(DAY, 1, CAST(@Moc AS DATETIME2(0)));

    BEGIN TRY
        BEGIN TRANSACTION;
        IF OBJECT_ID('tempdb..#Lech') IS NOT NULL DROP TABLE #Lech;

        ;WITH CT AS (
            SELECT MaHV, SUM(TongTien) AS Tong12T
            FROM dbo.HOA_DON
            WHERE NgayLap >= @Tu AND NgayLap < @Den
            GROUP BY MaHV
        ), DM AS (
            SELECT MaHV, SUM(DiemCong) AS TongDiem
            FROM dbo.LICH_SU_DIEM
            GROUP BY MaHV
        ), Tinh AS (
            SELECT hv.MaHV,
                   hv.TongChiTieuNam AS ChiTieuCu,
                   ISNULL(ct.Tong12T, 0) AS ChiTieuMoi,
                   hv.DiemLoyalty AS DiemCu,
                   ISNULL(dm.TongDiem, 0) AS DiemMoi,
                   hv.MaHang AS MaHangCu,
                   (SELECT TOP (1) h.MaHang FROM dbo.HANG_HOI_VIEN h
                    WHERE h.NguongChiTieuToiThieu <= ISNULL(ct.Tong12T, 0)
                    ORDER BY h.NguongChiTieuToiThieu DESC) AS MaHangMoi
            FROM dbo.HOI_VIEN hv
            LEFT JOIN CT ct ON ct.MaHV = hv.MaHV
            LEFT JOIN DM dm ON dm.MaHV = hv.MaHV
        )
        SELECT * INTO #Lech
        FROM Tinh
        WHERE ChiTieuCu <> ChiTieuMoi
           OR DiemCu <> DiemMoi
           OR ISNULL(MaHangCu, -1) <> ISNULL(MaHangMoi, -1);

        INSERT dbo.NHAT_KY_DOI_SOAT(MaHV, ChiTieuCu, ChiTieuMoi, DiemCu, DiemMoi, MaHangCu, MaHangMoi, GhiChu)
        SELECT MaHV, ChiTieuCu, ChiTieuMoi, DiemCu, DiemMoi, MaHangCu, MaHangMoi,
               N'Doi soat cua so 12 thang den ' + CONVERT(varchar(10), @Moc, 23)
        FROM #Lech;

        UPDATE hv
           SET TongChiTieuNam = l.ChiTieuMoi,
               DiemLoyalty = CASE WHEN l.DiemMoi < 0 THEN 0 ELSE l.DiemMoi END,
               MaHang = l.MaHangMoi
        FROM dbo.HOI_VIEN hv
        JOIN #Lech l ON l.MaHV = hv.MaHV;

        DECLARE @SoLech INT = (SELECT COUNT(*) FROM #Lech);
        COMMIT TRANSACTION;
        SELECT @Moc AS NgayDoiSoat, @SoLech AS SoHoiVienDieuChinh;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* 9. Cap quyen cho fitlife_web neu ton tai */
IF DATABASE_PRINCIPAL_ID(N'fitlife_web') IS NOT NULL
BEGIN
    GRANT SELECT, INSERT, UPDATE ON dbo.NHAT_KY_DOI_SOAT TO fitlife_web;
    GRANT SELECT, INSERT, UPDATE ON dbo.CHI_TIET_HOA_DON_SP TO fitlife_web;
    GRANT SELECT, INSERT, UPDATE ON dbo.DANH_GIA_PT TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_ThanhToanGoiTap TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_BanSanPham TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_DoiSoatDem TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_CheckIn_HoiVien TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_CheckOut_HoiVien TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_DieuChuyenNhanVien TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_CapNhatLuong TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_TinhLuongThang TO fitlife_web;
    GRANT EXECUTE ON dbo.sp_DieuChinhTonKho TO fitlife_web;
END
GO

PRINT N'Da nang cap thanh cong vai tro 2 cap, NHAT_KY_DOI_SOAT, sp_DoiSoatDem, sp_BanSanPham, DANH_GIA_PT.';
GO
