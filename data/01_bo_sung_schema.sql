/* Chạy SAU DATA.sql.
   DATA.sql chỉ có dòng hóa đơn cho GÓI TẬP (CHI_TIET_HOA_DON), trong khi màn hình bán hàng
   bán SẢN PHẨM bán lẻ + có giảm giá %. Script này bổ sung đúng phần thiếu đó. */
USE FitLifeHub;
GO
SET NOCOUNT ON;
GO

-- % giảm giá áp trên toàn hóa đơn
IF COL_LENGTH('dbo.HOA_DON', 'GiamGiaPhanTram') IS NULL
    ALTER TABLE dbo.HOA_DON
        ADD GiamGiaPhanTram DECIMAL(5,2) NOT NULL
            CONSTRAINT DF_HD_GiamGiaPT DEFAULT (0);
GO
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_HD_GiamGiaPT')
    ALTER TABLE dbo.HOA_DON
        ADD CONSTRAINT CK_HD_GiamGiaPT CHECK (GiamGiaPhanTram BETWEEN 0 AND 100);
GO

-- Dòng hóa đơn cho sản phẩm bán lẻ
IF OBJECT_ID(N'dbo.CHI_TIET_HOA_DON_SP', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CHI_TIET_HOA_DON_SP
    (
        MaHD      INT NOT NULL,
        MaSP      INT NOT NULL,
        SoLuong   INT NOT NULL,
        DonGia    DECIMAL(18,2) NOT NULL,
        ThanhTien DECIMAL(18,2) NOT NULL,
        CONSTRAINT PK_CHI_TIET_HOA_DON_SP PRIMARY KEY (MaHD, MaSP),
        CONSTRAINT FK_CTHDSP_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
        CONSTRAINT FK_CTHDSP_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
        CONSTRAINT CK_CTHDSP_SoLuong CHECK (SoLuong > 0),
        CONSTRAINT CK_CTHDSP_Tien CHECK (DonGia >= 0 AND ThanhTien >= 0)
    );
    CREATE INDEX IX_CTHDSP_MaSP ON dbo.CHI_TIET_HOA_DON_SP(MaSP) INCLUDE (SoLuong);
END;
GO
PRINT N'Đã bổ sung HOA_DON.GiamGiaPhanTram và CHI_TIET_HOA_DON_SP.';
GO
