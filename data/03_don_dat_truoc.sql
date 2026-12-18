/* Chạy SAU DATA.sql, 01_bo_sung_schema.sql và 02_du_lieu_demo.sql.
   Thêm luồng "khách đặt mua trước -> nhân viên bán hàng xác nhận -> thu tiền khi khách nhận hàng":
   - DON_DAT_TRUOC         : đơn do hội viên đặt (trạng thái ChoXacNhan / DaXacNhan / TuChoi / DaHoanTat)
   - CHI_TIET_DON_DAT_TRUOC: các sản phẩm trong đơn
   Khi nhân viên bấm "Thanh toán và in hóa đơn", hóa đơn thật (HOA_DON) mới được tạo và đơn chuyển sang DaHoanTat.
   Có thể chạy lại: bảng chỉ tạo 1 lần, đơn mẫu chỉ nạp khi bảng còn trống. */
USE FitLifeHub;
GO
SET NOCOUNT ON;
GO

IF OBJECT_ID(N'dbo.DON_DAT_TRUOC', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.DON_DAT_TRUOC
    (
        MaDon      INT IDENTITY(1,1) NOT NULL,
        MaHV       INT NOT NULL,
        MaCN       INT NOT NULL,
        NgayDat    DATETIME2(0) NOT NULL CONSTRAINT DF_DDT_NgayDat DEFAULT (SYSDATETIME()),
        TrangThai  NVARCHAR(20) NOT NULL CONSTRAINT DF_DDT_TrangThai DEFAULT (N'ChoXacNhan'),
        LyDoTuChoi NVARCHAR(255) NULL,
        MaNVXuLy   INT NULL,
        NgayXuLy   DATETIME2(0) NULL,
        MaHD       INT NULL,
        CONSTRAINT PK_DON_DAT_TRUOC PRIMARY KEY (MaDon),
        CONSTRAINT FK_DDT_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
        CONSTRAINT FK_DDT_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
        CONSTRAINT FK_DDT_NV FOREIGN KEY (MaNVXuLy) REFERENCES dbo.NHAN_VIEN(MaNV),
        CONSTRAINT FK_DDT_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
        CONSTRAINT CK_DDT_TrangThai CHECK (TrangThai IN (N'ChoXacNhan', N'DaXacNhan', N'TuChoi', N'DaHoanTat'))
    );
    CREATE INDEX IX_DDT_CN_TrangThai ON dbo.DON_DAT_TRUOC(MaCN, TrangThai, NgayDat DESC);
    CREATE INDEX IX_DDT_HV ON dbo.DON_DAT_TRUOC(MaHV);
END;
GO

IF OBJECT_ID(N'dbo.CHI_TIET_DON_DAT_TRUOC', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CHI_TIET_DON_DAT_TRUOC
    (
        MaDon   INT NOT NULL,
        MaSP    INT NOT NULL,
        SoLuong INT NOT NULL,
        CONSTRAINT PK_CHI_TIET_DON_DAT_TRUOC PRIMARY KEY (MaDon, MaSP),
        CONSTRAINT FK_CTDDT_Don FOREIGN KEY (MaDon) REFERENCES dbo.DON_DAT_TRUOC(MaDon),
        CONSTRAINT FK_CTDDT_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
        CONSTRAINT CK_CTDDT_SoLuong CHECK (SoLuong > 0)
    );
END;
GO

/* Đơn mẫu (chi nhánh 1). Cần hội viên mẫu do 02_du_lieu_demo.sql tạo. */
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF NOT EXISTS (SELECT 1 FROM dbo.DON_DAT_TRUOC)
   AND EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE SDT = '0901234567')
BEGIN
    DECLARE @bao  INT = (SELECT MaHV FROM dbo.HOI_VIEN WHERE SDT = '0901234567');
    DECLARE @ha   INT = (SELECT MaHV FROM dbo.HOI_VIEN WHERE SDT = '0902345678');
    DECLARE @khoa INT = (SELECT MaHV FROM dbo.HOI_VIEN WHERE SDT = '0903456789');
    DECLARE @lan  INT = (SELECT MaHV FROM dbo.HOI_VIEN WHERE SDT = '0904567890');
    DECLARE @huy  INT = (SELECT MaHV FROM dbo.HOI_VIEN WHERE SDT = '0905678901');
    DECLARE @nv   INT = (SELECT MaNV FROM dbo.NHAN_VIEN WHERE HoTen = N'Trần Minh Anh');

    DECLARE @d TABLE (Seq INT, MaHV INT, PhutTruoc INT, TrangThai NVARCHAR(20), LyDo NVARCHAR(255), NVXuLy INT);
    INSERT @d VALUES
      (1, @bao,  25,  N'ChoXacNhan', NULL, NULL),
      (2, @ha,   70,  N'ChoXacNhan', NULL, NULL),
      (3, @khoa, 110, N'ChoXacNhan', NULL, NULL),   -- có hàng hết kho để minh họa cảnh báo
      (4, @lan,  180, N'DaXacNhan',  NULL, @nv),    -- đã xác nhận, chờ khách đến nhận và trả tiền
      (5, @huy,  240, N'TuChoi',     N'Sản phẩm tạm hết hàng, vui lòng đặt lại sau.', @nv);

    DECLARE @l TABLE (Seq INT, MaSP INT, SoLuong INT);
    INSERT @l VALUES (1,1,1),(1,10,2),(1,20,1),   -- Whey 2 kg Chocolate + 2 bình nước + thảm yoga 6 mm = 2.040.000 ₫
                     (2,2,1),(2,11,2),
                     (3,21,1),(3,11,1),
                     (4,3,1),
                     (5,1,5);

    DECLARE @s INT = 1, @ma INT;
    WHILE @s <= 5
    BEGIN
        INSERT dbo.DON_DAT_TRUOC(MaHV, MaCN, NgayDat, TrangThai, LyDoTuChoi, MaNVXuLy, NgayXuLy)
        SELECT MaHV, 1, DATEADD(MINUTE, -PhutTruoc, SYSDATETIME()), TrangThai, LyDo, NVXuLy,
               CASE WHEN NVXuLy IS NULL THEN NULL ELSE DATEADD(MINUTE, -PhutTruoc + 10, SYSDATETIME()) END
        FROM @d WHERE Seq = @s;
        SET @ma = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.CHI_TIET_DON_DAT_TRUOC(MaDon, MaSP, SoLuong)
        SELECT @ma, MaSP, SoLuong FROM @l WHERE Seq = @s;
        SET @s += 1;
    END;
END;

COMMIT TRANSACTION;
GO
PRINT N'Đã tạo bảng đơn đặt trước và nạp đơn mẫu.';
GO
