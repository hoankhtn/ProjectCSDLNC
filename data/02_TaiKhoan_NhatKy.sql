/* ============================================================================
   BO SUNG: TAI KHOAN DANG NHAP + NHAT KY THAO TAC CHO WEBSITE
   Chay SAU DATA.sql. Chay lai nhieu lan van an toan.
   Mat khau KHONG nam trong file nay: dung `npm run seed:accounts` (thu muc src/my-app)
   de tao tai khoan dau tien, sau do quan ly tao them tren giao dien.
   ============================================================================ */
USE FitLifeHub;
GO
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'dbo.TAI_KHOAN', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TAI_KHOAN
    (
        MaTK             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_TAI_KHOAN PRIMARY KEY,
        TenDangNhap      VARCHAR(50)   NOT NULL,
        MatKhauHash      VARCHAR(255)  NOT NULL,            -- scrypt$N$r$p$salt$hash (khong luu mat khau goc)
        VaiTro           VARCHAR(20)   NOT NULL,
        HoTen            NVARCHAR(100) NOT NULL,
        MaNV             INT NULL,
        MaHV             INT NULL,
        TrangThai        VARCHAR(20)   NOT NULL CONSTRAINT DF_TK_TT DEFAULT ('HoatDong'),
        SoLanSaiLienTiep INT           NOT NULL CONSTRAINT DF_TK_Sai DEFAULT (0),
        KhoaDen          DATETIME2(0)  NULL,
        NgayTao          DATETIME2(0)  NOT NULL CONSTRAINT DF_TK_NgayTao DEFAULT (SYSDATETIME()),
        DangNhapCuoi     DATETIME2(0)  NULL,
        CONSTRAINT FK_TK_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
        CONSTRAINT FK_TK_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
        CONSTRAINT CK_TK_VaiTro CHECK (VaiTro IN ('BanGiamDoc', 'QuanLyCN', 'LeTan', 'BanHang', 'PT', 'HoiVien')),
        CONSTRAINT CK_TK_TrangThai CHECK (TrangThai IN ('HoatDong', 'Khoa')),
        -- Nhan su chi nhanh / PT phai gan NHAN_VIEN, hoi vien phai gan HOI_VIEN, Ban Giam Doc khong gan hoi vien.
        CONSTRAINT CK_TK_LienKet CHECK (
            (VaiTro IN ('QuanLyCN', 'LeTan', 'BanHang', 'PT') AND MaNV IS NOT NULL AND MaHV IS NULL) OR
            (VaiTro = 'HoiVien' AND MaHV IS NOT NULL AND MaNV IS NULL) OR
            (VaiTro = 'BanGiamDoc' AND MaHV IS NULL)
        )
    );
    CREATE UNIQUE INDEX UX_TK_TenDangNhap ON dbo.TAI_KHOAN(TenDangNhap);
    CREATE UNIQUE INDEX UX_TK_MaNV ON dbo.TAI_KHOAN(MaNV) WHERE MaNV IS NOT NULL;
    CREATE UNIQUE INDEX UX_TK_MaHV ON dbo.TAI_KHOAN(MaHV) WHERE MaHV IS NOT NULL;
END
GO

IF OBJECT_ID(N'dbo.NHAT_KY', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.NHAT_KY
    (
        MaNK        BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_NHAT_KY PRIMARY KEY,
        ThoiGian    DATETIME2(0)  NOT NULL CONSTRAINT DF_NK_TG DEFAULT (SYSDATETIME()),
        MaTK        INT           NULL,
        TenDangNhap VARCHAR(50)   NULL,
        VaiTro      VARCHAR(20)   NULL,
        HanhDong    VARCHAR(40)   NOT NULL,
        DoiTuong    VARCHAR(40)   NULL,
        MaDoiTuong  VARCHAR(40)   NULL,
        ChiTiet     NVARCHAR(1000) NULL,
        DiaChiIP    VARCHAR(64)   NULL
    );
    CREATE INDEX IX_NHAT_KY_ThoiGian ON dbo.NHAT_KY(ThoiGian DESC);
END
GO

-- Tai khoan web chi can doc/ghi cac bang nghiep vu + 2 bang moi, khong can quyen quan tri.
-- (Doi ten user neu ban dat khac.)
IF DATABASE_PRINCIPAL_ID(N'fitlife_web') IS NOT NULL
BEGIN
    GRANT SELECT, INSERT, UPDATE ON dbo.TAI_KHOAN TO fitlife_web;
    GRANT SELECT, INSERT ON dbo.NHAT_KY TO fitlife_web;
END
GO
PRINT N'Da tao bang TAI_KHOAN va NHAT_KY.';
GO
