-- Core schema, partitioning, indexes, triggers, and stored procedures.
IF DB_ID(N'ProjectCSDLNC_Test') IS NULL
    EXEC(N'CREATE DATABASE ProjectCSDLNC_Test;');

USE ProjectCSDLNC_Test;
GO

-- DANGER: this script drops and recreates the project schema and its data.
-- Run only against a disposable test database.
DROP PROCEDURE IF EXISTS dbo.sp_XacNhanThanhToan;
DROP PROCEDURE IF EXISTS dbo.sp_DoiSoatDem;
DROP PROCEDURE IF EXISTS dbo.sp_DoiSoatTongHop;
DROP PROCEDURE IF EXISTS dbo.sp_KiemTraTongHoaDon;
DROP TABLE IF EXISTS dbo.CHECK_IN;
DROP TABLE IF EXISTS dbo.LICH_HEN_PT;
DROP TABLE IF EXISTS dbo.NHAT_KY_DOI_SOAT;
DROP TABLE IF EXISTS dbo.TH_DOANH_THU_ITEM_NGAY;
DROP TABLE IF EXISTS dbo.TH_DOANH_THU_NGAY;
DROP TABLE IF EXISTS dbo.LICH_SU_DIEM;
DROP TABLE IF EXISTS dbo.CHI_TIET_HOA_DON;
DROP TABLE IF EXISTS dbo.HOA_DON;
DROP TABLE IF EXISTS dbo.TON_KHO;
DROP TABLE IF EXISTS dbo.HOI_VIEN;
DROP TABLE IF EXISTS dbo.GOI_DICH_VU;
DROP TABLE IF EXISTS dbo.SAN_PHAM;
DROP TABLE IF EXISTS dbo.NHAN_VIEN;
DROP TABLE IF EXISTS dbo.CHI_NHANH;
DROP TABLE IF EXISTS dbo.HANG_HOI_VIEN;
DROP TYPE IF EXISTS dbo.KieuDongHD;
IF EXISTS (SELECT 1 FROM sys.partition_schemes WHERE name = N'PS_Ngay')
    DROP PARTITION SCHEME PS_Ngay;
IF EXISTS (SELECT 1 FROM sys.partition_functions WHERE name = N'PF_Ngay')
    DROP PARTITION FUNCTION PF_Ngay;
GO

-- 1. Hàm phân vùng theo tháng, bao phủ toàn bộ dữ liệu 2025-2027
CREATE PARTITION FUNCTION PF_Ngay (DATETIME2(0))
AS RANGE RIGHT FOR VALUES (
    '20250101', '20250201', '20250301', '20250401', '20250501', '20250601',
    '20250701', '20250801', '20250901', '20251001', '20251101', '20251201',
    '20260101', '20260201', '20260301', '20260401', '20260501', '20260601',
    '20260701', '20260801', '20260901', '20261001', '20261101', '20261201',
    '20270101', '20270201', '20270301', '20270401', '20270501', '20270601',
    '20270701', '20270801', '20270901', '20271001', '20271101', '20271201',
    '20280101'
);
GO

CREATE PARTITION SCHEME PS_Ngay AS PARTITION PF_Ngay ALL TO ([PRIMARY]);
GO

-- 1. BẢNG DANH MỤC
CREATE TABLE dbo.HANG_HOI_VIEN (
    MaHang VARCHAR(10) CONSTRAINT PK_HANG_HOI_VIEN PRIMARY KEY,
    TenHang NVARCHAR(50) NOT NULL CONSTRAINT UQ_HANG_TenHang UNIQUE,
    NguongChiTieuToiThieu DECIMAL(18,2) NOT NULL CONSTRAINT DF_HANG_Nguong DEFAULT 0,
    CONSTRAINT UQ_HANG_Nguong UNIQUE (NguongChiTieuToiThieu),                        -- [A7] ngưỡng các hạng khác nhau (LY-QT13)
    CONSTRAINT CK_HANG_TenHang CHECK (TenHang IN (N'Silver', N'Gold', N'Platinum')), -- [A7] LY-QT13
    CONSTRAINT CK_HANG_Nguong CHECK (NguongChiTieuToiThieu >= 0)
);

CREATE TABLE dbo.CHI_NHANH (
    MaCN VARCHAR(10) CONSTRAINT PK_CHI_NHANH PRIMARY KEY,
    TenCN NVARCHAR(100) NOT NULL
);

CREATE TABLE dbo.NHAN_VIEN (
    MaNV VARCHAR(10) CONSTRAINT PK_NHAN_VIEN PRIMARY KEY,
    TenNV NVARCHAR(100) NOT NULL   -- [A9 chưa chốt] Chương 2 ghi HoTen, script ghi TenNV
);

CREATE TABLE dbo.SAN_PHAM (
    MaSP VARCHAR(10) CONSTRAINT PK_SAN_PHAM PRIMARY KEY,
    TenSP NVARCHAR(150) NOT NULL,
    Loai NVARCHAR(50) NULL,
    GiaBan DECIMAL(18,2) NOT NULL,
    MucTonToiThieu INT NOT NULL CONSTRAINT DF_SP_MucTon DEFAULT 0,
    CONSTRAINT CK_SP_GiaBan CHECK (GiaBan > 0),                 -- [A5] BL-QT3: giá bán > 0
    CONSTRAINT CK_SP_MucTon CHECK (MucTonToiThieu >= 0)
);

CREATE TABLE dbo.GOI_DICH_VU (
    MaGoi VARCHAR(10) CONSTRAINT PK_GOI_DICH_VU PRIMARY KEY,
    TenGoi NVARCHAR(150) NOT NULL,
    Loai NVARCHAR(50) NULL,
    ThoiHanThang INT NOT NULL,
    SoBuoiPT INT NOT NULL CONSTRAINT DF_GOI_SoBuoiPT DEFAULT 0,
    GiaTien DECIMAL(18,2) NOT NULL,
    CONSTRAINT CK_GOI_ThoiHan CHECK (ThoiHanThang IN (3, 6, 12)), -- [A6] mục 2.2
    CONSTRAINT CK_GOI_SoBuoi  CHECK (SoBuoiPT >= 0),
    CONSTRAINT CK_GOI_GiaTien CHECK (GiaTien > 0)                 -- [A5] mục 2.2
);
GO

-- 2. HOI_VIEN (có cột tích lũy phục vụ Loyalty - phi chuẩn hóa có chủ đích)
CREATE TABLE dbo.HOI_VIEN (
    MaHV VARCHAR(10) CONSTRAINT PK_HOI_VIEN PRIMARY KEY,
    HoTen NVARCHAR(100) NOT NULL,
    SDT VARCHAR(15) NOT NULL CONSTRAINT UQ_HV_SDT UNIQUE,
    Email VARCHAR(150) NULL,
    CCCD VARCHAR(20) NULL,
    GioiTinh NVARCHAR(10) NULL,
    NgaySinh DATE NULL,
    NgayDangKy DATE NOT NULL CONSTRAINT DF_HV_NgayDK DEFAULT CAST(GETDATE() AS DATE),
    TongChiTieuNam DECIMAL(18,2) NOT NULL CONSTRAINT DF_HV_ChiTieu DEFAULT 0,
    DiemLoyalty INT NOT NULL CONSTRAINT DF_HV_Diem DEFAULT 0,
    MaHang VARCHAR(10) NOT NULL CONSTRAINT DF_HV_MaHang DEFAULT 'H01',
    CONSTRAINT FK_HV_Hang FOREIGN KEY (MaHang) REFERENCES dbo.HANG_HOI_VIEN(MaHang),
    CONSTRAINT CK_HV_ChiTieu CHECK (TongChiTieuNam >= 0),
    CONSTRAINT CK_HV_Diem CHECK (DiemLoyalty >= 0)
);
CREATE INDEX IX_HV_MaHang ON dbo.HOI_VIEN(MaHang);
GO

-- 3. TON_KHO (PK kép: chi nhánh + sản phẩm)
CREATE TABLE dbo.TON_KHO (
    MaCN VARCHAR(10) NOT NULL,
    MaSP VARCHAR(10) NOT NULL,
    SoLuongTon INT NOT NULL CONSTRAINT DF_TK_SL DEFAULT 0,
    CONSTRAINT PK_TON_KHO PRIMARY KEY (MaCN, MaSP),
    CONSTRAINT FK_TK_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT FK_TK_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
    CONSTRAINT CK_TK_SL CHECK (SoLuongTon >= 0)
);
GO

-- 4. HOA_DON & CHI_TIET_HOA_DON
CREATE TABLE dbo.HOA_DON (
    MaHD VARCHAR(15) NOT NULL,
    NgayLap DATETIME2(0) NOT NULL CONSTRAINT DF_HD_NgayLap DEFAULT SYSDATETIME(),
    MaCN VARCHAR(10) NOT NULL,
    MaNV VARCHAR(10) NOT NULL,
    MaHV VARCHAR(10) NULL,          -- NULL = khách lẻ, không phải hội viên
    TongTien DECIMAL(18,2) NOT NULL CONSTRAINT DF_HD_TongTien DEFAULT 0,
    GiamGia DECIMAL(18,2) NOT NULL CONSTRAINT DF_HD_GiamGia DEFAULT 0,
    HinhThucTT NVARCHAR(30) NOT NULL,   -- [A3] NOT NULL + CHECK theo HD-QT3
    CONSTRAINT FK_HD_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT FK_HD_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_HD_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT CK_HD_HinhThucTT CHECK (HinhThucTT IN (N'Tiền mặt', N'VNPay', N'Thẻ')),  -- [A3]
    CONSTRAINT CK_HD_TongTien CHECK (TongTien >= 0),
    CONSTRAINT CK_HD_GiamGia CHECK (GiamGia >= 0),
    CONSTRAINT PK_HOA_DON PRIMARY KEY NONCLUSTERED (MaHD) ON [PRIMARY]
) ON PS_Ngay(NgayLap);
CREATE CLUSTERED INDEX CX_HD_NgayLap_MaHD
    ON dbo.HOA_DON(NgayLap, MaHD) ON PS_Ngay(NgayLap);

CREATE TABLE dbo.CHI_TIET_HOA_DON (
    MaHD VARCHAR(15) NOT NULL,
    Dong INT NOT NULL,
    MaGoi VARCHAR(10) NULL,
    MaSP VARCHAR(10) NULL,
    SoLuong INT NOT NULL,
    DonGia DECIMAL(18,2) NOT NULL,
    ThanhTien DECIMAL(18,2) NOT NULL,
    NgayLap DATETIME2(0) NOT NULL,   -- phi chuẩn hóa từ HOA_DON để lọc/phân vùng theo ngày không cần JOIN
    CONSTRAINT PK_CTHD PRIMARY KEY (MaHD, Dong),
    CONSTRAINT FK_CTHD_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
    CONSTRAINT FK_CTHD_Goi FOREIGN KEY (MaGoi) REFERENCES dbo.GOI_DICH_VU(MaGoi),
    CONSTRAINT FK_CTHD_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
    CONSTRAINT CK_CTHD_Dong CHECK (Dong >= 1),                         -- [A11] HD-QT11
    CONSTRAINT CK_CTHD_SL CHECK (SoLuong > 0),
    CONSTRAINT CK_CTHD_DonGia CHECK (DonGia >= 0),
    CONSTRAINT CK_CTHD_ThanhTien CHECK (ThanhTien = SoLuong * DonGia),
    -- Mỗi dòng chỉ là MỘT trong hai: gói dịch vụ HOẶC sản phẩm
    CONSTRAINT CK_CTHD_GoiHoacSP CHECK (
        (MaGoi IS NOT NULL AND MaSP IS NULL) OR (MaGoi IS NULL AND MaSP IS NOT NULL)
    )
);
GO

-- 5. LICH_SU_DIEM
CREATE TABLE dbo.LICH_SU_DIEM (
    MaLS VARCHAR(20) CONSTRAINT PK_LICH_SU_DIEM PRIMARY KEY,
    MaHV VARCHAR(10) NOT NULL,
    MaHD VARCHAR(15) NOT NULL,   -- [A4] NOT NULL theo ERD
    DiemCong INT NOT NULL,
    ThoiDiem DATETIME2(0) NOT NULL CONSTRAINT DF_LSD_ThoiDiem DEFAULT SYSDATETIME(),
    CONSTRAINT FK_LSD_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_LSD_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
    CONSTRAINT UQ_LSD_MaHD UNIQUE (MaHD),                -- [A4] LY-QT5: mỗi hóa đơn đúng một dòng lịch sử điểm
    CONSTRAINT CK_LSD_DiemCong CHECK (DiemCong >= 0)     -- [A4] LY-QT1
);
GO

CREATE OR ALTER TRIGGER dbo.TR_CTHD_NgayLap
ON dbo.CHI_TIET_HOA_DON
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted AS i
        INNER JOIN dbo.HOA_DON AS hd ON hd.MaHD = i.MaHD
        WHERE i.NgayLap <> hd.NgayLap
    )
        THROW 50009, N'NgayLap của chi tiết phải trùng với ngày lập hóa đơn.', 1;
END;
GO

CREATE OR ALTER TRIGGER dbo.TR_LSD_HoiVien
ON dbo.LICH_SU_DIEM
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted AS i
        INNER JOIN dbo.HOA_DON AS hd ON hd.MaHD = i.MaHD
        WHERE hd.MaHV IS NULL OR hd.MaHV <> i.MaHV
    )
        THROW 50010, N'Lịch sử điểm chỉ được gắn với đúng hội viên của hóa đơn.', 1;
END;
GO

CREATE TABLE dbo.TH_DOANH_THU_NGAY (
    Ngay DATE NOT NULL, MaCN VARCHAR(10) NOT NULL,
    SoHoaDon INT NOT NULL DEFAULT 0, DoanhThu DECIMAL(18,2) NOT NULL DEFAULT 0,
    CONSTRAINT PK_TH_DT_NGAY PRIMARY KEY (Ngay, MaCN),
    CONSTRAINT FK_TH_DT_NGAY_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN));

CREATE TABLE dbo.TH_DOANH_THU_ITEM_NGAY (
    Ngay DATE NOT NULL, MaCN VARCHAR(10) NOT NULL,
    Loai CHAR(1) NOT NULL CHECK (Loai IN ('G','S')),   -- G = gói, S = sản phẩm
    MaItem VARCHAR(10) NOT NULL,
    SoLuong INT NOT NULL DEFAULT 0, DoanhThu DECIMAL(18,2) NOT NULL DEFAULT 0,
    CONSTRAINT PK_TH_DT_ITEM PRIMARY KEY (Ngay, MaCN, Loai, MaItem),
    CONSTRAINT FK_TH_DT_ITEM_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_TH_DT_ITEM_SL CHECK (SoLuong >= 0),
    CONSTRAINT CK_TH_DT_ITEM_DT CHECK (DoanhThu >= 0));

CREATE TABLE dbo.LICH_HEN_PT (
    MaLichHen VARCHAR(15) NOT NULL CONSTRAINT PK_LICH_HEN_PT PRIMARY KEY,
    MaHV VARCHAR(10) NOT NULL,
    MaPT VARCHAR(10) NOT NULL,
    MaCN VARCHAR(10) NOT NULL,
    ThoiGianBatDau DATETIME2(0) NOT NULL,
    ThoiGianKetThuc DATETIME2(0) NOT NULL,
    TrangThai NVARCHAR(30) NOT NULL,
    NgayTao DATETIME2(0) NOT NULL,
    CONSTRAINT FK_LH_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_LH_PT FOREIGN KEY (MaPT) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_LH_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT UQ_LH_PT_BatDau UNIQUE (MaPT, ThoiGianBatDau),
    CONSTRAINT CK_LH_ThoiGian CHECK (ThoiGianBatDau < ThoiGianKetThuc),
    CONSTRAINT CK_LH_TrangThai CHECK (TrangThai IN (N'Đã hoàn thành', N'Đã hủy', N'Đã đặt')),
    CONSTRAINT CK_LH_NgayTao CHECK (NgayTao <= ThoiGianBatDau)
);

CREATE TABLE dbo.CHECK_IN (
    MaCheckIn VARCHAR(15) NOT NULL CONSTRAINT PK_CHECK_IN PRIMARY KEY,
    MaYeuCau VARCHAR(20) NOT NULL CONSTRAINT UQ_CHECK_IN_MaYeuCau UNIQUE,
    MaHV VARCHAR(10) NOT NULL,
    MaCN VARCHAR(10) NOT NULL,
    MaThietBi VARCHAR(30) NOT NULL,
    ThoiGianVao DATETIME2(0) NULL,
    ThoiGianRa DATETIME2(0) NULL,
    KetQuaXacThuc NVARCHAR(20) NOT NULL,
    LyDoTuChoi NVARCHAR(100) NULL,
    ThoiGianGhiNhan DATETIME2(0) NOT NULL,
    CONSTRAINT FK_CI_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_CI_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_CI_KetQua CHECK (KetQuaXacThuc IN (N'Thành công', N'Từ chối')),
    CONSTRAINT CK_CI_ThoiGian CHECK (
        (ThoiGianVao IS NULL AND ThoiGianRa IS NULL)
        OR (ThoiGianVao IS NOT NULL AND ThoiGianRa IS NOT NULL AND ThoiGianRa >= ThoiGianVao)
    ),
    CONSTRAINT CK_CI_KetQua_ChiTiet CHECK (
        (KetQuaXacThuc = N'Thành công' AND ThoiGianVao IS NOT NULL
            AND ThoiGianRa IS NOT NULL AND LyDoTuChoi IS NULL)
        OR (KetQuaXacThuc = N'Từ chối' AND ThoiGianVao IS NULL
            AND ThoiGianRa IS NULL AND LyDoTuChoi IS NOT NULL)
    )
);

CREATE TABLE dbo.NHAT_KY_DOI_SOAT (
    MaNK BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_NHAT_KY_DOI_SOAT PRIMARY KEY,
    MaHV VARCHAR(10) NOT NULL,
    ChiTieuCu DECIMAL(18,2) NOT NULL,
    ChiTieuMoi DECIMAL(18,2) NOT NULL,
    DiemCu INT NOT NULL,
    DiemMoi INT NOT NULL,
    HangCu VARCHAR(10) NOT NULL,
    HangMoi VARCHAR(10) NOT NULL,
    ThoiDiem DATETIME2(0) NOT NULL CONSTRAINT DF_NKDS_ThoiDiem DEFAULT SYSDATETIME(),
    CONSTRAINT FK_NKDS_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_NKDS_HangCu FOREIGN KEY (HangCu) REFERENCES dbo.HANG_HOI_VIEN(MaHang),
    CONSTRAINT FK_NKDS_HangMoi FOREIGN KEY (HangMoi) REFERENCES dbo.HANG_HOI_VIEN(MaHang)
);

-- 6. INDEX hỗ trợ truy vấn / báo cáo
-- Báo cáo theo thời gian + chi nhánh
CREATE INDEX IX_HD_NgayLap_CN ON dbo.HOA_DON(NgayLap, MaCN) INCLUDE (TongTien, GiamGia);
-- Tra cứu hóa đơn theo hội viên (xét hạng, lịch sử mua)
CREATE INDEX IX_HD_MaHV       ON dbo.HOA_DON(MaHV) INCLUDE (NgayLap, TongTien);
CREATE INDEX IX_HD_CN_NgayLap ON dbo.HOA_DON(MaCN, NgayLap) INCLUDE (TongTien, GiamGia);
-- Gói/SP bán chạy
CREATE INDEX IX_CTHD_Goi_Ngay ON dbo.CHI_TIET_HOA_DON(MaGoi, NgayLap) INCLUDE (SoLuong, ThanhTien) WHERE MaGoi IS NOT NULL;
CREATE INDEX IX_CTHD_SP_Ngay  ON dbo.CHI_TIET_HOA_DON(MaSP, NgayLap)  INCLUDE (SoLuong, ThanhTien) WHERE MaSP  IS NOT NULL;
-- Lịch sử điểm (IX_LSD_MaHD đã bỏ: UQ_LSD_MaHD tự tạo chỉ mục trên MaHD)
CREATE INDEX IX_LSD_MaHV      ON dbo.LICH_SU_DIEM(MaHV, ThoiDiem);
GO

CREATE TYPE dbo.KieuDongHD AS TABLE (
    MaGoi VARCHAR(10) NULL,
    MaSP VARCHAR(10) NULL,
    SoLuong INT NOT NULL,
    CHECK (SoLuong > 0),
    CHECK (
        (MaGoi IS NOT NULL AND MaSP IS NULL)
        OR (MaGoi IS NULL AND MaSP IS NOT NULL)
    )
);
GO

CREATE OR ALTER PROCEDURE dbo.sp_XacNhanThanhToan
    @MaHD VARCHAR(15),
    @MaCN VARCHAR(10),
    @MaNV VARCHAR(10),
    @MaHV VARCHAR(10) = NULL,
    @GiamGia DECIMAL(18,2),
    @HinhThucTT NVARCHAR(30),
    @Dong dbo.KieuDongHD READONLY
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @Now DATETIME2(0) = SYSDATETIME();
    DECLARE @TongTruocGiam DECIMAL(18,2);
    DECLARE @TongTien DECIMAL(18,2);
    DECLARE @Diem INT;
    DECLARE @Ngay DATE = CONVERT(DATE, @Now);
    DECLARE @SoSanPham INT;
    DECLARE @SoDongDaTru INT;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM @Dong)
            THROW 50001, N'Hóa đơn phải có ít nhất một dòng chi tiết.', 1;

        IF @MaHV IS NULL AND EXISTS (SELECT 1 FROM @Dong WHERE MaGoi IS NOT NULL)
            THROW 50002, N'Khách lẻ không thể mua gói dịch vụ.', 1;

        IF @MaHV IS NOT NULL
            AND NOT EXISTS (
                SELECT 1
                FROM dbo.HOI_VIEN WITH (UPDLOCK, HOLDLOCK)
                WHERE MaHV = @MaHV
            )
            THROW 50006, N'Mã hội viên không tồn tại.', 1;

        SELECT
            CONVERT(INT, ROW_NUMBER() OVER (ORDER BY d.MaGoi, d.MaSP, d.SoLuong)) AS Dong,
            d.MaGoi,
            d.MaSP,
            d.SoLuong,
            COALESCE(g.GiaTien, sp.GiaBan) AS DonGia,
            CONVERT(DECIMAL(18,2), d.SoLuong * COALESCE(g.GiaTien, sp.GiaBan)) AS ThanhTien
        INTO #ChiTiet
        FROM @Dong AS d
        LEFT JOIN dbo.GOI_DICH_VU AS g ON g.MaGoi = d.MaGoi
        LEFT JOIN dbo.SAN_PHAM AS sp ON sp.MaSP = d.MaSP;

        IF EXISTS (SELECT 1 FROM #ChiTiet WHERE DonGia IS NULL OR ThanhTien IS NULL)
            THROW 50003, N'Mã gói hoặc sản phẩm không tồn tại hoặc không có giá bán.', 1;

        SELECT @TongTruocGiam = SUM(ThanhTien)
        FROM #ChiTiet;

        IF @GiamGia IS NULL OR @GiamGia < 0 OR @GiamGia > @TongTruocGiam
            THROW 50004, N'Giảm giá phải từ 0 đến tổng tiền trước giảm giá.', 1;

        SET @TongTien = @TongTruocGiam - @GiamGia;

        INSERT INTO dbo.HOA_DON
            (MaHD, NgayLap, MaCN, MaNV, MaHV, TongTien, GiamGia, HinhThucTT)
        VALUES
            (@MaHD, @Now, @MaCN, @MaNV, @MaHV, @TongTien, @GiamGia, @HinhThucTT);

        INSERT INTO dbo.CHI_TIET_HOA_DON
            (MaHD, Dong, MaGoi, MaSP, SoLuong, DonGia, ThanhTien, NgayLap)
        SELECT @MaHD, Dong, MaGoi, MaSP, SoLuong, DonGia, ThanhTien, @Now
        FROM #ChiTiet;

        SELECT MaSP, SUM(SoLuong) AS SoLuong
        INTO #SanPhamBan
        FROM #ChiTiet
        WHERE MaSP IS NOT NULL
        GROUP BY MaSP;

        SELECT @SoSanPham = COUNT(*) FROM #SanPhamBan;

        UPDATE tk
        SET SoLuongTon = tk.SoLuongTon - spb.SoLuong
        FROM dbo.TON_KHO AS tk WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN #SanPhamBan AS spb ON spb.MaSP = tk.MaSP
        WHERE tk.MaCN = @MaCN
          AND tk.SoLuongTon >= spb.SoLuong;

        SET @SoDongDaTru = @@ROWCOUNT;
        IF @SoDongDaTru <> @SoSanPham
            THROW 50005, N'Tồn kho không đủ hoặc chưa được khai báo cho sản phẩm tại chi nhánh.', 1;

        UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK, HOLDLOCK)
        SET SoHoaDon = SoHoaDon + 1,
            DoanhThu = DoanhThu + @TongTien
        WHERE Ngay = @Ngay AND MaCN = @MaCN;

        IF @@ROWCOUNT = 0
            INSERT INTO dbo.TH_DOANH_THU_NGAY (Ngay, MaCN, SoHoaDon, DoanhThu)
            VALUES (@Ngay, @MaCN, 1, @TongTien);

        SELECT
            CONVERT(CHAR(1), CASE WHEN MaGoi IS NOT NULL THEN 'G' ELSE 'S' END) AS Loai,
            CONVERT(VARCHAR(10), COALESCE(MaGoi, MaSP)) AS MaItem,
            SUM(SoLuong) AS SoLuong,
            SUM(ThanhTien) AS DoanhThu
        INTO #DoanhThuItem
        FROM #ChiTiet
        GROUP BY CASE WHEN MaGoi IS NOT NULL THEN 'G' ELSE 'S' END,
                 COALESCE(MaGoi, MaSP);

        UPDATE summary
        SET SoLuong = summary.SoLuong + item.SoLuong,
            DoanhThu = summary.DoanhThu + item.DoanhThu
        FROM dbo.TH_DOANH_THU_ITEM_NGAY AS summary WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN #DoanhThuItem AS item
            ON item.Loai = summary.Loai AND item.MaItem = summary.MaItem
        WHERE summary.Ngay = @Ngay AND summary.MaCN = @MaCN;

        INSERT INTO dbo.TH_DOANH_THU_ITEM_NGAY (Ngay, MaCN, Loai, MaItem, SoLuong, DoanhThu)
        SELECT @Ngay, @MaCN, item.Loai, item.MaItem, item.SoLuong, item.DoanhThu
        FROM #DoanhThuItem AS item
        WHERE NOT EXISTS (
            SELECT 1
            FROM dbo.TH_DOANH_THU_ITEM_NGAY AS summary WITH (UPDLOCK, HOLDLOCK)
            WHERE summary.Ngay = @Ngay
              AND summary.MaCN = @MaCN
              AND summary.Loai = item.Loai
              AND summary.MaItem = item.MaItem
        );

        IF @MaHV IS NOT NULL
        BEGIN
            SET @Diem = CONVERT(INT, FLOOR(@TongTien / 100000.0));

            INSERT INTO dbo.LICH_SU_DIEM (MaLS, MaHV, MaHD, DiemCong, ThoiDiem)
            VALUES (CONCAT('LS', @MaHD), @MaHV, @MaHD, @Diem, @Now);

            UPDATE hv
            SET TongChiTieuNam = hv.TongChiTieuNam + @TongTien,
                DiemLoyalty = hv.DiemLoyalty + @Diem,
                MaHang = (
                    SELECT TOP (1) h.MaHang
                    FROM dbo.HANG_HOI_VIEN AS h
                    WHERE h.NguongChiTieuToiThieu <= hv.TongChiTieuNam + @TongTien
                    ORDER BY h.NguongChiTieuToiThieu DESC
                )
            FROM dbo.HOI_VIEN AS hv
            WHERE hv.MaHV = @MaHV;
        END;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_DoiSoatDem
    @AsOf DATETIME2(0) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    SET @AsOf = COALESCE(@AsOf, SYSDATETIME());

    BEGIN TRY
        BEGIN TRANSACTION;

        ;WITH ChiTieu AS (
            SELECT MaHV, SUM(TongTien) AS TongChiTieu
            FROM dbo.HOA_DON
            WHERE MaHV IS NOT NULL
              AND NgayLap >= DATEADD(MONTH, -12, @AsOf)
              AND NgayLap <= @AsOf
            GROUP BY MaHV
        ),
        Diem AS (
            SELECT MaHV, SUM(DiemCong) AS DiemLoyalty
            FROM dbo.LICH_SU_DIEM
            GROUP BY MaHV
        )
        SELECT
            hv.MaHV,
            CONVERT(DECIMAL(18,2), COALESCE(c.TongChiTieu, 0)) AS ChiTieuMoi,
            CONVERT(INT, COALESCE(d.DiemLoyalty, 0)) AS DiemMoi,
            hang.MaHang AS HangMoi
        INTO #LoyaltyTinhLai
        FROM dbo.HOI_VIEN AS hv
        LEFT JOIN ChiTieu AS c ON c.MaHV = hv.MaHV
        LEFT JOIN Diem AS d ON d.MaHV = hv.MaHV
        OUTER APPLY (
            SELECT TOP (1) h.MaHang
            FROM dbo.HANG_HOI_VIEN AS h
            WHERE h.NguongChiTieuToiThieu <= COALESCE(c.TongChiTieu, 0)
            ORDER BY h.NguongChiTieuToiThieu DESC
        ) AS hang;

        IF EXISTS (SELECT 1 FROM #LoyaltyTinhLai WHERE HangMoi IS NULL)
            THROW 50007, N'Không tìm được hạng hội viên phù hợp; cần có một hạng với ngưỡng 0.', 1;

        INSERT INTO dbo.NHAT_KY_DOI_SOAT
            (MaHV, ChiTieuCu, ChiTieuMoi, DiemCu, DiemMoi, HangCu, HangMoi)
        SELECT hv.MaHV, hv.TongChiTieuNam, calc.ChiTieuMoi,
               hv.DiemLoyalty, calc.DiemMoi, hv.MaHang, calc.HangMoi
        FROM dbo.HOI_VIEN AS hv
        INNER JOIN #LoyaltyTinhLai AS calc ON calc.MaHV = hv.MaHV
        WHERE hv.TongChiTieuNam <> calc.ChiTieuMoi
           OR hv.DiemLoyalty <> calc.DiemMoi
           OR hv.MaHang <> calc.HangMoi;

        UPDATE hv
        SET TongChiTieuNam = calc.ChiTieuMoi,
            DiemLoyalty = calc.DiemMoi,
            MaHang = calc.HangMoi
        FROM dbo.HOI_VIEN AS hv
        INNER JOIN #LoyaltyTinhLai AS calc ON calc.MaHV = hv.MaHV
        WHERE hv.TongChiTieuNam <> calc.ChiTieuMoi
           OR hv.DiemLoyalty <> calc.DiemMoi
           OR hv.MaHang <> calc.HangMoi;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_KiemTraTongHoaDon
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        hd.MaHD,
        hd.TongTien AS TongTienDangLuu,
        CONVERT(DECIMAL(18,2), COALESCE(SUM(ct.ThanhTien), 0) - hd.GiamGia) AS TongTienTinhLai,
        hd.GiamGia
    FROM dbo.HOA_DON AS hd
    LEFT JOIN dbo.CHI_TIET_HOA_DON AS ct ON ct.MaHD = hd.MaHD
    GROUP BY hd.MaHD, hd.TongTien, hd.GiamGia
    HAVING hd.TongTien <> COALESCE(SUM(ct.ThanhTien), 0) - hd.GiamGia;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_DoiSoatTongHop
    @SoNgay INT = 2
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @SoNgay IS NULL OR @SoNgay < 1
        THROW 50008, N'SoNgay phải lớn hơn hoặc bằng 1.', 1;

    DECLARE @TuNgay DATE = DATEADD(DAY, -@SoNgay, CONVERT(DATE, SYSDATETIME()));
    DECLARE @DenNgay DATETIME2(0) = DATEADD(DAY, 1, CONVERT(DATE, SYSDATETIME()));

    BEGIN TRY
        BEGIN TRANSACTION;

        DELETE FROM dbo.TH_DOANH_THU_ITEM_NGAY WHERE Ngay >= @TuNgay;
        DELETE FROM dbo.TH_DOANH_THU_NGAY WHERE Ngay >= @TuNgay;

        INSERT INTO dbo.TH_DOANH_THU_NGAY (Ngay, MaCN, SoHoaDon, DoanhThu)
        SELECT CONVERT(DATE, NgayLap), MaCN, COUNT(*), SUM(TongTien)
        FROM dbo.HOA_DON
        WHERE NgayLap >= @TuNgay AND NgayLap < @DenNgay
        GROUP BY CONVERT(DATE, NgayLap), MaCN;

        INSERT INTO dbo.TH_DOANH_THU_ITEM_NGAY (Ngay, MaCN, Loai, MaItem, SoLuong, DoanhThu)
        SELECT
            CONVERT(DATE, hd.NgayLap),
            hd.MaCN,
            CASE WHEN ct.MaGoi IS NOT NULL THEN 'G' ELSE 'S' END,
            COALESCE(ct.MaGoi, ct.MaSP),
            SUM(ct.SoLuong),
            SUM(ct.ThanhTien)
        FROM dbo.CHI_TIET_HOA_DON AS ct
        INNER JOIN dbo.HOA_DON AS hd
            ON hd.MaHD = ct.MaHD AND hd.NgayLap = ct.NgayLap
        WHERE hd.NgayLap >= @TuNgay AND hd.NgayLap < @DenNgay
        GROUP BY CONVERT(DATE, hd.NgayLap), hd.MaCN,
                 CASE WHEN ct.MaGoi IS NOT NULL THEN 'G' ELSE 'S' END,
                 COALESCE(ct.MaGoi, ct.MaSP);

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
