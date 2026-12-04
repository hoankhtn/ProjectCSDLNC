/*==============================================================================
 FITLIFE HUB - SCRIPT HOAN CHINH CHO VAN DE 1 (NGHEN CHECK-IN) VA VAN DE 3
 SQL Server 2016 SP1+ / SQL Server Management Studio (SSMS)

 NGUON SCHEMA:
   File "Báo cáo - Cơ sở dữ liệu nâng cao.docx", phần D. Thiết kế bảng vật lý.
   Script chỉ tạo NHỮNG BẢNG CẦN THIẾT cho P1 va P3, không tạo toàn bộ hệ thống.

 CAC QUY TAC QUAN TRONG DE GIU DUNG VOI BAN VAT LY:
   1. CHECK_IN dung cac cot: MaCheckIn, MaHV, MaTB, ThoiGianVao, ThoiGianRa.
      KHONG them MaCN vao CHECK_IN. Chi nhanh duoc tra qua THIET_BI.MaCN.
   2. Dung ten HOC_VIEN_GOI_TAP (khong doi thanh HOI_VIEN_GOI_TAP).
   3. MaCheckIn la INT IDENTITY va PK. Khi partition CHECK_IN theo ThoiGianVao,
      PK(MaCheckIn) duoc giu bang nonclustered index tren PRIMARY; clustered index
      cua bang duoc sap xep theo (ThoiGianVao, MaCheckIn) tren partition scheme.
   4. Khong them MaYeuCau, KetQuaXacThuc, LyDoTuChoi, MaPhong hay SucChuaPhong.
      Schema goc khong co cac cot/bang do.
   5. Check-in bi tu choi khong duoc INSERT vao CHECK_IN; CHECK_IN chi luu luot vao
      thuc te. Chong lap dua tren MaHV + MaTB + cua so thoi gian la bien phap gan dung,
      khong the idempotency tuyet doi khi schema khong co MaYeuCau.
   6. Schema chua co phong va suc chua, vi vay chi co the thong ke so luot check-in /
      so hoi vien hien dien theo chi nhanh va khung gio, chua tinh duoc % lap day phong.

 DU LIEU KIEM THU:
   - 12 CHI_NHANH; 120 NHAN_VIEN; 100.000 HOI_VIEN.
   - 3 GOI_DICH_VU; 200.000 HOC_VIEN_GOI_TAP (moi hoi vien co 1 goi het han va
     1 goi con hieu luc); 24 THIET_BI (2 thiet bi/chi nhanh).
   - 900.000 CHECK_IN: 300.000 dong/thang trong 09, 10, 11/2026.
   - 300.000 HOA_DON: 100.000 hoa don/thang trong 09, 10, 11/2026.
   Tat ca la du lieu gia lap phuc vu benchmark, khong phai du lieu van hanh that.

 CAC KHOI DO HIEN THI EXECUTION PLAN + STATISTICS IO/TIME:
   P1-A: truy van kiem tra han goi truoc Covering Index.
   P1-B: cung truy van sau Covering Index.
   P3-A: bao cao CHECK_IN tren ban sao khong partition.
   P3-B: cung bao cao tren CHECK_IN da partition theo thang.
   P3-C: sau khi them index (MaTB, ThoiGianVao) tren CHECK_IN partition.
   P3-D/E: bao cao HOA_DON theo thang/chi nhanh truoc va sau index.
   P1-C: chay sp_CheckIn_HoiVien; do CPU time va elapsed time trong Messages.

 HUONG DAN:
   - Chay cac khoi SETUP + SINH DU LIEU truoc, khi Ctrl+M dang OFF de khong tao
     qua nhieu execution plan khong can chup.
   - Khi do tung khoi P1-A/P1-B/P3-A.../P1-C: bat Ctrl+M, boi den CHI KHOI do
     va nhan F5. Chup tab Execution Plan va tab Messages.
   - Chay tren database lab rieng. Script xoa va tao lai cac bang do script quan ly.
==============================================================================*/

/*==============================================================================
 0. TAO DATABASE KIEM THU VA DON CAC DOI TUONG CUA SCRIPT
==============================================================================*/
IF DB_ID(N'FitLifeHub_P1_P3_PhysicalLab') IS NULL
    EXEC(N'CREATE DATABASE FitLifeHub_P1_P3_PhysicalLab');
GO
USE FitLifeHub_P1_P3_PhysicalLab;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'dbo.sp_CheckIn_HoiVien', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_CheckIn_HoiVien;
GO

DROP TABLE IF EXISTS dbo.CHECK_IN_BENCH_BASELINE;
DROP TABLE IF EXISTS dbo.CHI_TIET_HOA_DON;
DROP TABLE IF EXISTS dbo.HOA_DON;
DROP TABLE IF EXISTS dbo.CHECK_IN;
DROP TABLE IF EXISTS dbo.HOC_VIEN_GOI_TAP;
DROP TABLE IF EXISTS dbo.THIET_BI;
DROP TABLE IF EXISTS dbo.CN_DICH_VU;
DROP TABLE IF EXISTS dbo.DICH_VU;
DROP TABLE IF EXISTS dbo.GOI_DICH_VU;
DROP TABLE IF EXISTS dbo.NHAN_VIEN;
DROP TABLE IF EXISTS dbo.HOI_VIEN;
DROP TABLE IF EXISTS dbo.HANG_HOI_VIEN;
DROP TABLE IF EXISTS dbo.CHI_NHANH;
GO

IF EXISTS (SELECT 1 FROM sys.partition_schemes WHERE name = N'PS_CHECK_IN_MONTH')
    DROP PARTITION SCHEME PS_CHECK_IN_MONTH;
GO
IF EXISTS (SELECT 1 FROM sys.partition_functions WHERE name = N'PF_CHECK_IN_MONTH')
    DROP PARTITION FUNCTION PF_CHECK_IN_MONTH;
GO

/*==============================================================================
 1. TAO CAC BANG NGHIEP VU THEO BAN VAT LY
==============================================================================*/
CREATE TABLE dbo.CHI_NHANH
(
    MaCN       INT IDENTITY(1,1) NOT NULL,
    TenCN      NVARCHAR(100) NOT NULL,
    DiaChi     NVARCHAR(255) NULL,
    SDT        VARCHAR(15) NULL,
    GioMoCua   TIME(0) NULL,
    GioDongCua TIME(0) NULL,
    CONSTRAINT PK_CHI_NHANH PRIMARY KEY CLUSTERED (MaCN)
);
GO

CREATE TABLE dbo.HANG_HOI_VIEN
(
    MaHang INT IDENTITY(1,1) NOT NULL,
    TenHang NVARCHAR(50) NOT NULL,
    NguongChiTieuToiThieu DECIMAL(18,2) NOT NULL
        CONSTRAINT DF_HANG_HOI_VIEN_Nguong DEFAULT (0),
    CONSTRAINT PK_HANG_HOI_VIEN PRIMARY KEY CLUSTERED (MaHang),
    CONSTRAINT CK_HANG_HOI_VIEN_Nguong CHECK (NguongChiTieuToiThieu >= 0)
);
GO

CREATE TABLE dbo.HOI_VIEN
(
    MaHV INT IDENTITY(1,1) NOT NULL,
    HoTen NVARCHAR(100) NOT NULL,
    SDT VARCHAR(15) NULL,
    Email VARCHAR(254) NULL,
    CCCD VARCHAR(12) NULL,
    GioiTinh NVARCHAR(10) NULL,
    NgaySinh DATE NULL,
    NgayDangKy DATE NOT NULL
        CONSTRAINT DF_HOI_VIEN_NgayDangKy DEFAULT (CONVERT(DATE, GETDATE())),
    TongChiTieuNam DECIMAL(18,2) NOT NULL
        CONSTRAINT DF_HOI_VIEN_TongChiTieuNam DEFAULT (0),
    MaHang INT NULL,
    DiemLoyalty INT NOT NULL
        CONSTRAINT DF_HOI_VIEN_DiemLoyalty DEFAULT (0),
    CONSTRAINT PK_HOI_VIEN PRIMARY KEY CLUSTERED (MaHV),
    CONSTRAINT FK_HOI_VIEN_HANG FOREIGN KEY (MaHang)
        REFERENCES dbo.HANG_HOI_VIEN(MaHang),
    CONSTRAINT CK_HOI_VIEN_TongChiTieu CHECK (TongChiTieuNam >= 0),
    CONSTRAINT CK_HOI_VIEN_Diem CHECK (DiemLoyalty >= 0)
);
GO
CREATE UNIQUE NONCLUSTERED INDEX UQ_HOI_VIEN_Email
ON dbo.HOI_VIEN(Email) WHERE Email IS NOT NULL;
GO
CREATE UNIQUE NONCLUSTERED INDEX UQ_HOI_VIEN_CCCD
ON dbo.HOI_VIEN(CCCD) WHERE CCCD IS NOT NULL;
GO

CREATE TABLE dbo.NHAN_VIEN
(
    MaNV INT IDENTITY(1,1) NOT NULL,
    MaCN INT NOT NULL,
    HoTen NVARCHAR(100) NOT NULL,
    SDT VARCHAR(15) NULL,
    ChucVu NVARCHAR(50) NULL,
    NgayVaoLam DATE NOT NULL,
    TrangThai NVARCHAR(30) NOT NULL,
    CONSTRAINT PK_NHAN_VIEN PRIMARY KEY CLUSTERED (MaNV),
    CONSTRAINT FK_NHAN_VIEN_CHI_NHANH FOREIGN KEY (MaCN)
        REFERENCES dbo.CHI_NHANH(MaCN)
);
GO

CREATE TABLE dbo.GOI_DICH_VU
(
    MaGoi INT IDENTITY(1,1) NOT NULL,
    TenGoi NVARCHAR(150) NOT NULL,
    LoaiGoi NVARCHAR(50) NULL,
    ThoiHanThang INT NOT NULL,
    SoBuoiPT INT NOT NULL CONSTRAINT DF_GOI_DV_SoBuoiPT DEFAULT (0),
    GiaTien DECIMAL(18,2) NOT NULL,
    TrangThai NVARCHAR(30) NOT NULL,
    NgayTao DATETIME2(0) NOT NULL CONSTRAINT DF_GOI_DV_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_GOI_DICH_VU PRIMARY KEY CLUSTERED (MaGoi),
    CONSTRAINT CK_GOI_DV_ThoiHan CHECK (ThoiHanThang > 0),
    CONSTRAINT CK_GOI_DV_SoBuoi CHECK (SoBuoiPT >= 0),
    CONSTRAINT CK_GOI_DV_Gia CHECK (GiaTien >= 0)
);
GO

CREATE TABLE dbo.HOC_VIEN_GOI_TAP
(
    MaHVGoi INT IDENTITY(1,1) NOT NULL,
    MaHV INT NOT NULL,
    MaGoi INT NOT NULL,
    NgayBatDau DATE NOT NULL,
    NgayHetHan DATE NOT NULL,
    SoBuoiPTConLai INT NOT NULL CONSTRAINT DF_HVGoi_SoBuoi DEFAULT (0),
    TrangThai NVARCHAR(30) NOT NULL,
    CONSTRAINT PK_HOC_VIEN_GOI_TAP PRIMARY KEY CLUSTERED (MaHVGoi),
    CONSTRAINT FK_HVGoi_HOI_VIEN FOREIGN KEY (MaHV)
        REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_HVGoi_GOI_DV FOREIGN KEY (MaGoi)
        REFERENCES dbo.GOI_DICH_VU(MaGoi),
    CONSTRAINT CK_HVGoi_Ngay CHECK (NgayHetHan >= NgayBatDau),
    CONSTRAINT CK_HVGoi_SoBuoi CHECK (SoBuoiPTConLai >= 0)
);
GO

CREATE TABLE dbo.DICH_VU
(
    MaDV INT IDENTITY(1,1) NOT NULL,
    TenDV NVARCHAR(150) NOT NULL,
    LoaiDV NVARCHAR(50) NULL,
    CONSTRAINT PK_DICH_VU PRIMARY KEY CLUSTERED (MaDV)
);
GO

CREATE TABLE dbo.CN_DICH_VU
(
    MaCN INT NOT NULL,
    MaDV INT NOT NULL,
    CONSTRAINT PK_CN_DICH_VU PRIMARY KEY CLUSTERED (MaCN, MaDV),
    CONSTRAINT FK_CN_DV_CHI_NHANH FOREIGN KEY (MaCN)
        REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT FK_CN_DV_DICH_VU FOREIGN KEY (MaDV)
        REFERENCES dbo.DICH_VU(MaDV)
);
GO

CREATE TABLE dbo.THIET_BI
(
    MaTB INT IDENTITY(1,1) NOT NULL,
    MaCN INT NOT NULL,
    TenTB NVARCHAR(150) NOT NULL,
    LoaiTB NVARCHAR(50) NULL,
    CONSTRAINT PK_THIET_BI PRIMARY KEY CLUSTERED (MaTB),
    CONSTRAINT FK_THIET_BI_CHI_NHANH FOREIGN KEY (MaCN)
        REFERENCES dbo.CHI_NHANH(MaCN)
);
GO

/* HOA_DON dung cho benchmark doanh thu theo thang cua P3. */
CREATE TABLE dbo.HOA_DON
(
    MaHD INT IDENTITY(1,1) NOT NULL,
    NgayLap DATETIME2(0) NOT NULL CONSTRAINT DF_HOA_DON_NgayLap DEFAULT (SYSDATETIME()),
    TongTien DECIMAL(18,2) NOT NULL CONSTRAINT DF_HOA_DON_TongTien DEFAULT (0),
    MaHV INT NOT NULL,
    MaNV INT NOT NULL,
    MaCN INT NOT NULL,
    HinhThucThanhToan NVARCHAR(40) NULL,
    CONSTRAINT PK_HOA_DON PRIMARY KEY CLUSTERED (MaHD),
    CONSTRAINT FK_HOA_DON_HOI_VIEN FOREIGN KEY (MaHV)
        REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_HOA_DON_NHAN_VIEN FOREIGN KEY (MaNV)
        REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_HOA_DON_CHI_NHANH FOREIGN KEY (MaCN)
        REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_HOA_DON_TongTien CHECK (TongTien >= 0)
);
GO

/*
 CHI_TIET_HOA_DON giu cac cot duoc liet ke trong ban vat ly.
 Tai lieu nguon khong chi ro khoa chinh cho bang nay, vi vay script khong tu them
 cot khoa moi; bang chi phuc vu tao du lieu lien quan hoa don trong lab.
*/
CREATE TABLE dbo.CHI_TIET_HOA_DON
(
    MaHD INT NOT NULL,
    MaGoi INT NOT NULL,
    MaHVGoi INT NULL,
    SoLuong INT NOT NULL CONSTRAINT DF_CTHD_SoLuong DEFAULT (1),
    DonGia DECIMAL(18,2) NOT NULL,
    GiamGia DECIMAL(18,2) NOT NULL CONSTRAINT DF_CTHD_GiamGia DEFAULT (0),
    TongTien DECIMAL(18,2) NOT NULL,
    CONSTRAINT FK_CTHD_HOA_DON FOREIGN KEY (MaHD)
        REFERENCES dbo.HOA_DON(MaHD),
    CONSTRAINT FK_CTHD_GOI_DV FOREIGN KEY (MaGoi)
        REFERENCES dbo.GOI_DICH_VU(MaGoi),
    CONSTRAINT FK_CTHD_HVGoi FOREIGN KEY (MaHVGoi)
        REFERENCES dbo.HOC_VIEN_GOI_TAP(MaHVGoi),
    CONSTRAINT CK_CTHD_SoLuong CHECK (SoLuong > 0),
    CONSTRAINT CK_CTHD_DonGia CHECK (DonGia >= 0),
    CONSTRAINT CK_CTHD_GiamGia CHECK (GiamGia >= 0),
    CONSTRAINT CK_CTHD_TongTien CHECK (TongTien >= 0)
);
GO

/*==============================================================================
 2. TAO PARTITION FUNCTION/SCHEME VA BANG CHECK_IN DUNG BAN VAT LY
    CHECK_IN khong co MaCN; MaCN duoc tra qua THIET_BI.
==============================================================================*/
CREATE PARTITION FUNCTION PF_CHECK_IN_MONTH (DATETIME2(0))
AS RANGE RIGHT FOR VALUES
(
    '20260901', '20261001', '20261101', '20261201', '20270101'
);
GO

CREATE PARTITION SCHEME PS_CHECK_IN_MONTH
AS PARTITION PF_CHECK_IN_MONTH ALL TO ([PRIMARY]);
GO

CREATE TABLE dbo.CHECK_IN
(
    MaCheckIn INT IDENTITY(1,1) NOT NULL,
    MaHV INT NOT NULL,
    MaTB INT NOT NULL,
    ThoiGianVao DATETIME2(0) NOT NULL
        CONSTRAINT DF_CHECK_IN_ThoiGianVao DEFAULT (SYSDATETIME()),
    ThoiGianRa DATETIME2(0) NULL,
    CONSTRAINT PK_CHECK_IN PRIMARY KEY NONCLUSTERED (MaCheckIn) ON [PRIMARY],
    CONSTRAINT FK_CHECK_IN_HOI_VIEN FOREIGN KEY (MaHV)
        REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_CHECK_IN_THIET_BI FOREIGN KEY (MaTB)
        REFERENCES dbo.THIET_BI(MaTB),
    CONSTRAINT CK_CHECK_IN_ThoiGianRa
        CHECK (ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao)
)
ON PS_CHECK_IN_MONTH(ThoiGianVao);
GO

/* Clustered index aligned voi partition scheme theo ThoiGianVao. */
CREATE CLUSTERED INDEX CX_CHECK_IN_ThoiGianVao_MaCheckIn
ON dbo.CHECK_IN(ThoiGianVao, MaCheckIn)
ON PS_CHECK_IN_MONTH(ThoiGianVao);
GO

/*
 Ban sao CHECK_IN benchmark truoc partition. Day khong phai bang nghiep vu trong
 mo hinh logic; cac cot nghiep vu van giong CHECK_IN trong ban vat ly.
*/
CREATE TABLE dbo.CHECK_IN_BENCH_BASELINE
(
    MaCheckIn INT IDENTITY(1,1) NOT NULL,
    MaHV INT NOT NULL,
    MaTB INT NOT NULL,
    ThoiGianVao DATETIME2(0) NOT NULL,
    ThoiGianRa DATETIME2(0) NULL,
    CONSTRAINT PK_CHECK_IN_BENCH_BASELINE PRIMARY KEY CLUSTERED (MaCheckIn),
    CONSTRAINT FK_CIBASE_HOI_VIEN FOREIGN KEY (MaHV)
        REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_CIBASE_THIET_BI FOREIGN KEY (MaTB)
        REFERENCES dbo.THIET_BI(MaTB),
    CONSTRAINT CK_CIBASE_ThoiGian CHECK
        (ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao)
);
GO

/*==============================================================================
 3. SINH DU LIEU DANH MUC VA NGUOI DUNG
==============================================================================*/
INSERT INTO dbo.CHI_NHANH (TenCN, DiaChi, SDT, GioMoCua, GioDongCua)
SELECT CONCAT(N'FitLife Hub - Chi nhánh ', v.MaCN),
       CONCAT(N'Địa chỉ mô phỏng ', v.MaCN),
       CONCAT('0283', RIGHT(CONCAT('000000', v.MaCN), 6)),
       '05:30', '22:00'
FROM (VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12)) AS v(MaCN);
GO

INSERT INTO dbo.HANG_HOI_VIEN (TenHang, NguongChiTieuToiThieu)
VALUES (N'Silver', 0), (N'Gold', 5000000), (N'Platinum', 15000000);
GO

INSERT INTO dbo.GOI_DICH_VU
    (TenGoi, LoaiGoi, ThoiHanThang, SoBuoiPT, GiaTien, TrangThai)
VALUES
    (N'Gym 12 tháng', N'Gym', 12, 0, 6000000, N'DangHoatDong'),
    (N'Yoga 12 tháng', N'Yoga', 12, 0, 7200000, N'DangHoatDong'),
    (N'PT 1-1 12 tháng', N'PT 1-1', 12, 24, 12000000, N'DangHoatDong');
GO

INSERT INTO dbo.DICH_VU (TenDV, LoaiDV)
VALUES (N'Gym', N'Tap luyen'),
       (N'Yoga', N'Tap luyen'),
       (N'GroupX', N'Tap luyen'),
       (N'Spa/Sauna', N'Tien ich');
GO

INSERT INTO dbo.CN_DICH_VU (MaCN, MaDV)
SELECT cn.MaCN, dv.MaDV
FROM dbo.CHI_NHANH AS cn
CROSS JOIN dbo.DICH_VU AS dv;
GO

/* Tao tap so 1..300.000, dung lai cho cac bang du lieu lon. */
IF OBJECT_ID(N'tempdb..#Numbers') IS NOT NULL DROP TABLE #Numbers;
;WITH D AS
(
    SELECT n FROM (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) AS x(n)
),
N AS
(
    SELECT TOP (300000)
           ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS n
    FROM D AS a
    CROSS JOIN D AS b
    CROSS JOIN D AS c
    CROSS JOIN D AS d
    CROSS JOIN D AS e
    CROSS JOIN D AS f
)
SELECT CONVERT(INT, n) AS n
INTO #Numbers
FROM N;
CREATE UNIQUE CLUSTERED INDEX CX_Numbers ON #Numbers(n);
GO

/* 100.000 hoi vien; cac cot theo dung bang HOI_VIEN trong ban vat ly. */
INSERT INTO dbo.HOI_VIEN
(
    HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy,
    TongChiTieuNam, MaHang, DiemLoyalty
)
SELECT
    CONCAT(N'Hội viên ', n),
    CONCAT('09', RIGHT(CONCAT('00000000', n), 8)),
    CONCAT('member', n, '@fitlife-demo.local'),
    RIGHT(CONCAT('000000000000', n), 12),
    CASE WHEN n % 2 = 0 THEN N'Nam' ELSE N'Nữ' END,
    DATEADD(DAY, -(n % 12000), CONVERT(DATE, GETDATE())),
    DATEADD(DAY, -(n % 1500), CONVERT(DATE, GETDATE())),
    CONVERT(DECIMAL(18,2), (n % 200) * 100000),
    CASE WHEN n % 3 = 0 THEN 1 WHEN n % 3 = 1 THEN 2 ELSE 3 END,
    n % 500
FROM #Numbers
WHERE n <= 100000;
GO

/* 120 nhan vien, 10 nhan vien/chi nhanh. */
INSERT INTO dbo.NHAN_VIEN
    (MaCN, HoTen, SDT, ChucVu, NgayVaoLam, TrangThai)
SELECT
    ((n - 1) / 10) + 1,
    CONCAT(N'Nhân viên ', n),
    CONCAT('08', RIGHT(CONCAT('00000000', n), 8)),
    CASE WHEN n % 4 = 0 THEN N'Quản lý chi nhánh'
         WHEN n % 4 = 1 THEN N'PT'
         WHEN n % 4 = 2 THEN N'Lễ tân'
         ELSE N'Nhân viên bán hàng' END,
    DATEADD(DAY, -(n % 2000), CONVERT(DATE, GETDATE())),
    N'DangLamViec'
FROM #Numbers
WHERE n <= 120;
GO

/* Moi hoi vien co 2 dang ky: mot goi het han va mot goi con hieu luc. */
INSERT INTO dbo.HOC_VIEN_GOI_TAP
    (MaHV, MaGoi, NgayBatDau, NgayHetHan, SoBuoiPTConLai, TrangThai)
SELECT n, 1,
       DATEADD(YEAR, -3, CONVERT(DATE, GETDATE())),
       DATEADD(YEAR, -2, CONVERT(DATE, GETDATE())),
       0, N'HetHan'
FROM #Numbers
WHERE n <= 100000
UNION ALL
SELECT n,
       CASE WHEN n % 3 = 0 THEN 3 WHEN n % 3 = 1 THEN 1 ELSE 2 END,
       DATEADD(YEAR, -1, CONVERT(DATE, GETDATE())),
       DATEADD(YEAR, 2, CONVERT(DATE, GETDATE())),
       CASE WHEN n % 3 = 0 THEN 20 ELSE 0 END,
       N'ConHieuLuc'
FROM #Numbers
WHERE n <= 100000;
GO

/* 24 thiet bi, 2 thiet bi/chi nhanh; MaCN nam o THIET_BI nhu ban vat ly. */
INSERT INTO dbo.THIET_BI (MaCN, TenTB, LoaiTB)
SELECT ((n - 1) / 2) + 1,
       CONCAT(N'Cửa kiểm soát ', n),
       N'QR/RFID'
FROM #Numbers
WHERE n <= 24;
GO

/*==============================================================================
 4. SINH 900.000 LUOT CHECK_IN VAO BANG BASELINE VA BANG PARTITIONED
    300.000 dong/thang x 09, 10, 11/2026.
==============================================================================*/
INSERT INTO dbo.CHECK_IN_BENCH_BASELINE (MaHV, MaTB, ThoiGianVao, ThoiGianRa)
SELECT
    ((n.n - 1) % 100000) + 1,
    ((n.n - 1) % 24) + 1,
    x.ThoiGianVao,
    DATEADD(MINUTE, 45 + (n.n % 75), x.ThoiGianVao)
FROM #Numbers AS n
CROSS JOIN (VALUES (9),(10),(11)) AS m(Thang)
CROSS APPLY
(
    SELECT DATEADD
    (
        MINUTE,
        360 + ((n.n * 17 + m.Thang * 13) % 960),
        DATEADD
        (
            DAY,
            (n.n - 1) % DAY(EOMONTH(DATEFROMPARTS(2026, m.Thang, 1))),
            CONVERT(DATETIME2(0), DATEFROMPARTS(2026, m.Thang, 1))
        )
    ) AS ThoiGianVao
) AS x;
GO

SET IDENTITY_INSERT dbo.CHECK_IN ON;
INSERT INTO dbo.CHECK_IN (MaCheckIn, MaHV, MaTB, ThoiGianVao, ThoiGianRa)
SELECT MaCheckIn, MaHV, MaTB, ThoiGianVao, ThoiGianRa
FROM dbo.CHECK_IN_BENCH_BASELINE;
SET IDENTITY_INSERT dbo.CHECK_IN OFF;
GO

/* 300.000 hoa don: 100.000 hoa don/thang x 09, 10, 11/2026. */
INSERT INTO dbo.HOA_DON
    (NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan)
SELECT
    DATEADD
    (
        MINUTE,
        420 + ((n.n * 11 + m.Thang * 19) % 900),
        DATEADD
        (
            DAY,
            (n.n - 1) % DAY(EOMONTH(DATEFROMPARTS(2026, m.Thang, 1))),
            CONVERT(DATETIME2(0), DATEFROMPARTS(2026, m.Thang, 1))
        )
    ),
    CONVERT(DECIMAL(18,2), 500000 + (n.n % 100) * 25000),
    ((n.n - 1) % 100000) + 1,
    ((n.n - 1) % 120) + 1,
    ((n.n - 1) % 12) + 1,
    CASE WHEN n.n % 3 = 0 THEN N'Tiền mặt'
         WHEN n.n % 3 = 1 THEN N'VNPay' ELSE N'Thẻ' END
FROM #Numbers AS n
CROSS JOIN (VALUES (9),(10),(11)) AS m(Thang)
WHERE n.n <= 100000;
GO

/* Mot dong chi tiet cho moi hoa don; giu nguyen cac cot trong bang vat ly. */
INSERT INTO dbo.CHI_TIET_HOA_DON
    (MaHD, MaGoi, MaHVGoi, SoLuong, DonGia, GiamGia, TongTien)
SELECT MaHD, 1, NULL, 1, TongTien, 0, TongTien
FROM dbo.HOA_DON;
GO

/*==============================================================================
 5. KIEM TRA SO DONG VA RANG BUOC DU LIEU BAN DAU
==============================================================================*/
SELECT N'CHI_NHANH' AS Bang, COUNT_BIG(*) AS SoDong FROM dbo.CHI_NHANH
UNION ALL SELECT N'HOI_VIEN', COUNT_BIG(*) FROM dbo.HOI_VIEN
UNION ALL SELECT N'NHAN_VIEN', COUNT_BIG(*) FROM dbo.NHAN_VIEN
UNION ALL SELECT N'HOC_VIEN_GOI_TAP', COUNT_BIG(*) FROM dbo.HOC_VIEN_GOI_TAP
UNION ALL SELECT N'THIET_BI', COUNT_BIG(*) FROM dbo.THIET_BI
UNION ALL SELECT N'CHECK_IN_BENCH_BASELINE', COUNT_BIG(*) FROM dbo.CHECK_IN_BENCH_BASELINE
UNION ALL SELECT N'CHECK_IN (partitioned)', COUNT_BIG(*) FROM dbo.CHECK_IN
UNION ALL SELECT N'HOA_DON', COUNT_BIG(*) FROM dbo.HOA_DON
UNION ALL SELECT N'CHI_TIET_HOA_DON', COUNT_BIG(*) FROM dbo.CHI_TIET_HOA_DON;
GO

DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS;
GO

/*==============================================================================
 6. P1-A: KIEM TRA HAN GOI TRUOC KHI TAO COVERING INDEX
    Bat Ctrl+M, chay rieng khoi nay de chup Actual Execution Plan.
==============================================================================*/
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
GO
DECLARE @MaHV_P1 INT = 50000;
DECLARE @NgayKiemTra_P1 DATE = CONVERT(DATE, GETDATE());

SELECT TOP (1)
       MaHVGoi,
       MaGoi,
       NgayBatDau,
       NgayHetHan,
       SoBuoiPTConLai
FROM dbo.HOC_VIEN_GOI_TAP
WHERE MaHV = @MaHV_P1
  AND TrangThai = N'ConHieuLuc'
  AND NgayBatDau <= @NgayKiemTra_P1
  AND NgayHetHan >= @NgayKiemTra_P1
ORDER BY NgayHetHan DESC
OPTION (RECOMPILE);
GO

/*==============================================================================
 7. P1-B: TAO COVERING INDEX VA CHAY LAI CUNG TRUY VAN
==============================================================================*/
CREATE NONCLUSTERED INDEX IX_HVGoi_CheckIn
ON dbo.HOC_VIEN_GOI_TAP (MaHV, TrangThai, NgayHetHan)
INCLUDE (NgayBatDau, MaHVGoi, MaGoi, SoBuoiPTConLai);
GO

DECLARE @MaHV_P1B INT = 50000;
DECLARE @NgayKiemTra_P1B DATE = CONVERT(DATE, GETDATE());

SELECT TOP (1)
       MaHVGoi,
       MaGoi,
       NgayBatDau,
       NgayHetHan,
       SoBuoiPTConLai
FROM dbo.HOC_VIEN_GOI_TAP
WHERE MaHV = @MaHV_P1B
  AND TrangThai = N'ConHieuLuc'
  AND NgayBatDau <= @NgayKiemTra_P1B
  AND NgayHetHan >= @NgayKiemTra_P1B
ORDER BY NgayHetHan DESC
OPTION (RECOMPILE);
GO

/*==============================================================================
 8. P3-A: BAO CAO CHECK_IN TREN BAN SAO CHUA PARTITION (BASELINE)
    Chi nhanh duoc loc qua THIET_BI.MaCN, khong phai cot trong CHECK_IN.
    Khung thoi gian benchmark: thang 10/2026, chi nhanh 3.
==============================================================================*/
DECLARE @P3A_Tu DATETIME2(0) = '20261001';
DECLARE @P3A_Den DATETIME2(0) = '20261101';
DECLARE @P3A_MaCN INT = 3;

SELECT
    DATEPART(HOUR, ci.ThoiGianVao) AS GioTrongNgay,
    COUNT_BIG(*) AS SoLuotCheckIn,
    COUNT(DISTINCT ci.MaHV) AS SoHoiVien
FROM dbo.CHECK_IN_BENCH_BASELINE AS ci
INNER JOIN dbo.THIET_BI AS tb ON tb.MaTB = ci.MaTB
WHERE tb.MaCN = @P3A_MaCN
  AND ci.ThoiGianVao >= @P3A_Tu
  AND ci.ThoiGianVao < @P3A_Den
GROUP BY DATEPART(HOUR, ci.ThoiGianVao)
ORDER BY GioTrongNgay
OPTION (RECOMPILE);
GO

/*==============================================================================
 9. P3-B: CUNG BAO CAO TREN CHECK_IN DA PARTITION, CHUA THEM NONCLUSTERED INDEX
    So sanh voi P3-A de thay tac dong cua partition theo ThoiGianVao.
==============================================================================*/
DECLARE @P3B_Tu DATETIME2(0) = '20261001';
DECLARE @P3B_Den DATETIME2(0) = '20261101';
DECLARE @P3B_MaCN INT = 3;

SELECT
    DATEPART(HOUR, ci.ThoiGianVao) AS GioTrongNgay,
    COUNT_BIG(*) AS SoLuotCheckIn,
    COUNT(DISTINCT ci.MaHV) AS SoHoiVien
FROM dbo.CHECK_IN AS ci
INNER JOIN dbo.THIET_BI AS tb ON tb.MaTB = ci.MaTB
WHERE tb.MaCN = @P3B_MaCN
  AND ci.ThoiGianVao >= @P3B_Tu
  AND ci.ThoiGianVao < @P3B_Den
GROUP BY DATEPART(HOUR, ci.ThoiGianVao)
ORDER BY GioTrongNgay
OPTION (RECOMPILE);
GO

/*==============================================================================
 10. P3-C: THEM INDEX CHO CHECK_IN DA PARTITION VA CHAY LAI
     MaTB duoc dung de loc chi nhanh qua THIET_BI; ThoiGianVao la partition key.
==============================================================================*/
CREATE NONCLUSTERED INDEX IX_CHECK_IN_MaTB_ThoiGianVao
ON dbo.CHECK_IN (MaTB, ThoiGianVao)
INCLUDE (MaHV, ThoiGianRa)
ON PS_CHECK_IN_MONTH(ThoiGianVao);
GO

DECLARE @P3C_Tu DATETIME2(0) = '20261001';
DECLARE @P3C_Den DATETIME2(0) = '20261101';
DECLARE @P3C_MaCN INT = 3;

SELECT
    DATEPART(HOUR, ci.ThoiGianVao) AS GioTrongNgay,
    COUNT_BIG(*) AS SoLuotCheckIn,
    COUNT(DISTINCT ci.MaHV) AS SoHoiVien
FROM dbo.CHECK_IN AS ci
INNER JOIN dbo.THIET_BI AS tb ON tb.MaTB = ci.MaTB
WHERE tb.MaCN = @P3C_MaCN
  AND ci.ThoiGianVao >= @P3C_Tu
  AND ci.ThoiGianVao < @P3C_Den
GROUP BY DATEPART(HOUR, ci.ThoiGianVao)
ORDER BY GioTrongNgay
OPTION (RECOMPILE);
GO

/*==============================================================================
 11. P3-D: DOANH THU THEO THANG/CHI NHANH TRUOC KHI TAO INDEX HOA_DON
==============================================================================*/
DECLARE @P3D_Tu DATETIME2(0) = '20261001';
DECLARE @P3D_Den DATETIME2(0) = '20261101';
DECLARE @P3D_MaCN INT = 3;

SELECT
    @P3D_MaCN AS MaCN,
    YEAR(NgayLap) AS Nam,
    MONTH(NgayLap) AS Thang,
    COUNT_BIG(*) AS SoHoaDon,
    SUM(TongTien) AS DoanhThu
FROM dbo.HOA_DON
WHERE MaCN = @P3D_MaCN
  AND NgayLap >= @P3D_Tu
  AND NgayLap < @P3D_Den
GROUP BY YEAR(NgayLap), MONTH(NgayLap)
OPTION (RECOMPILE);
GO

/*==============================================================================
 12. P3-E: TAO INDEX HOA_DON VA CHAY LAI CUNG TRUY VAN DOANH THU
==============================================================================*/
CREATE NONCLUSTERED INDEX IX_HOA_DON_MaCN_NgayLap
ON dbo.HOA_DON (MaCN, NgayLap)
INCLUDE (TongTien, MaHV);
GO

DECLARE @P3E_Tu DATETIME2(0) = '20261001';
DECLARE @P3E_Den DATETIME2(0) = '20261101';
DECLARE @P3E_MaCN INT = 3;

SELECT
    @P3E_MaCN AS MaCN,
    YEAR(NgayLap) AS Nam,
    MONTH(NgayLap) AS Thang,
    COUNT_BIG(*) AS SoHoaDon,
    SUM(TongTien) AS DoanhThu
FROM dbo.HOA_DON
WHERE MaCN = @P3E_MaCN
  AND NgayLap >= @P3E_Tu
  AND NgayLap < @P3E_Den
GROUP BY YEAR(NgayLap), MONTH(NgayLap)
OPTION (RECOMPILE);
GO

/*==============================================================================
 13. P1-C: INDEX DOI CHIEU LUOT GAN NHAT + STORED PROCEDURE CHECK-IN
     Index nay dung cac cot san co trong CHECK_IN; khong can MaYeuCau.
==============================================================================*/
CREATE NONCLUSTERED INDEX IX_CHECK_IN_HV_TB_ThoiGianVao
ON dbo.CHECK_IN (MaHV, MaTB, ThoiGianVao DESC)
INCLUDE (ThoiGianRa)
ON PS_CHECK_IN_MONTH(ThoiGianVao);
GO

CREATE OR ALTER PROCEDURE dbo.sp_CheckIn_HoiVien
    @MaHV INT,
    @MaTB INT,
    @ThoiGianVao DATETIME2(0) = NULL,
    @CuaSoChongLapGiay INT = 30
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @ThoiDiem DATETIME2(0) = ISNULL(@ThoiGianVao, SYSDATETIME());
    DECLARE @MaCN INT;
    DECLARE @MaCheckIn INT;
    DECLARE @MaCheckInTrung INT;
    DECLARE @LockResult INT;
    DECLARE @LockResource NVARCHAR(255);

    IF @MaHV IS NULL OR @MaTB IS NULL OR @CuaSoChongLapGiay < 0
        THROW 51001, N'Tham so check-in khong hop le.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;

        /* Khoa theo hoi vien + thiet bi de tranh 2 session cung ghi cung luc. */
        SET @LockResource = CONCAT(N'CHECKIN:', @MaHV, N':', @MaTB);
        EXEC @LockResult = sys.sp_getapplock
            @Resource = @LockResource,
            @LockMode = 'Exclusive',
            @LockOwner = 'Transaction',
            @LockTimeout = 3000;

        IF @LockResult < 0
            THROW 51002, N'Khong lay duoc khoa xu ly check-in.', 1;

        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE MaHV = @MaHV)
        BEGIN
            COMMIT TRANSACTION;
            SELECT N'REJECTED' AS KetQua,
                   N'Khong tim thay hoi vien' AS ThongBao,
                   CAST(NULL AS INT) AS MaCheckIn,
                   CAST(NULL AS INT) AS MaCN;
            RETURN;
        END;

        /* MaCN duoc suy ra tu THIET_BI.MaCN, dung schema khong luu MaCN trong CHECK_IN. */
        SELECT @MaCN = MaCN
        FROM dbo.THIET_BI
        WHERE MaTB = @MaTB;

        IF @MaCN IS NULL OR NOT EXISTS
           (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN = @MaCN)
        BEGIN
            COMMIT TRANSACTION;
            SELECT N'REJECTED' AS KetQua,
                   N'Thiet bi hoac chi nhanh khong hop le' AS ThongBao,
                   CAST(NULL AS INT) AS MaCheckIn,
                   @MaCN AS MaCN;
            RETURN;
        END;

        /* Kiem tra goi con hieu luc bang Covering Index IX_HVGoi_CheckIn. */
        IF NOT EXISTS
        (
            SELECT 1
            FROM dbo.HOC_VIEN_GOI_TAP
            WHERE MaHV = @MaHV
              AND TrangThai = N'ConHieuLuc'
              AND NgayBatDau <= CONVERT(DATE, @ThoiDiem)
              AND NgayHetHan >= CONVERT(DATE, @ThoiDiem)
        )
        BEGIN
            COMMIT TRANSACTION;
            SELECT N'REJECTED' AS KetQua,
                   N'Goi tap het han, chua bat dau hoac khong con hieu luc' AS ThongBao,
                   CAST(NULL AS INT) AS MaCheckIn,
                   @MaCN AS MaCN;
            RETURN;
        END;

        /*
          Schema khong co MaYeuCau. Day la kiem tra trung gan dung theo MaHV, MaTB
          va khoang thoi gian; khong the bao dam idempotency tuyet doi.
        */
        SELECT TOP (1) @MaCheckInTrung = MaCheckIn
        FROM dbo.CHECK_IN WITH (UPDLOCK, HOLDLOCK)
        WHERE MaHV = @MaHV
          AND MaTB = @MaTB
          AND ThoiGianVao >= DATEADD(SECOND, -@CuaSoChongLapGiay, @ThoiDiem)
          AND ThoiGianVao <= @ThoiDiem
        ORDER BY ThoiGianVao DESC;

        IF @MaCheckInTrung IS NOT NULL
        BEGIN
            COMMIT TRANSACTION;
            SELECT N'DUPLICATE' AS KetQua,
                   N'Da co luot check-in gan nhat; khong ghi them' AS ThongBao,
                   @MaCheckInTrung AS MaCheckIn,
                   @MaCN AS MaCN;
            RETURN;
        END;

        INSERT INTO dbo.CHECK_IN (MaHV, MaTB, ThoiGianVao, ThoiGianRa)
        VALUES (@MaHV, @MaTB, @ThoiDiem, NULL);

        SET @MaCheckIn = CONVERT(INT, SCOPE_IDENTITY());

        COMMIT TRANSACTION;

        SELECT N'SUCCESS' AS KetQua,
               N'Check-in thanh cong' AS ThongBao,
               @MaCheckIn AS MaCheckIn,
               @MaCN AS MaCN;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* Do procedure voi 1 yeu cau hop le, sau do gui lai cung timestamp de thay DUPLICATE. */
DECLARE @P1_ThoiDiem DATETIME2(0) = SYSDATETIME();
EXEC dbo.sp_CheckIn_HoiVien
    @MaHV = 50000,
    @MaTB = 5,
    @ThoiGianVao = @P1_ThoiDiem,
    @CuaSoChongLapGiay = 30;

EXEC dbo.sp_CheckIn_HoiVien
    @MaHV = 50000,
    @MaTB = 5,
    @ThoiGianVao = @P1_ThoiDiem,
    @CuaSoChongLapGiay = 30;
GO

/*==============================================================================
 14. QUERY TRA CUU DANH SACH CHECK-IN TRONG NGAY THEO GIO VA CHI NHANH
    MaCN duoc lay tu THIET_BI, do CHECK_IN khong chua cot MaCN.
==============================================================================*/
DECLARE @NgayTraCuu DATE = '2026-10-15';
DECLARE @GioTu TIME(0) = '17:00';
DECLARE @GioDen TIME(0) = '20:00';
DECLARE @MaCN_TraCuu INT = 3;
DECLARE @Tu DATETIME2(0) = DATEADD(SECOND,
    DATEDIFF(SECOND, CONVERT(TIME(0), '00:00:00'), @GioTu),
    CONVERT(DATETIME2(0), @NgayTraCuu));
DECLARE @Den DATETIME2(0) = DATEADD(SECOND,
    DATEDIFF(SECOND, CONVERT(TIME(0), '00:00:00'), @GioDen),
    CONVERT(DATETIME2(0), @NgayTraCuu));

SELECT ci.MaCheckIn, ci.MaHV, hv.HoTen, tb.MaCN,
       cn.TenCN, ci.MaTB, tb.TenTB, ci.ThoiGianVao, ci.ThoiGianRa
FROM dbo.CHECK_IN AS ci
INNER JOIN dbo.HOI_VIEN AS hv ON hv.MaHV = ci.MaHV
INNER JOIN dbo.THIET_BI AS tb ON tb.MaTB = ci.MaTB
INNER JOIN dbo.CHI_NHANH AS cn ON cn.MaCN = tb.MaCN
WHERE tb.MaCN = @MaCN_TraCuu
  AND ci.ThoiGianVao >= @Tu
  AND ci.ThoiGianVao < @Den
ORDER BY ci.ThoiGianVao
OPTION (RECOMPILE);
GO

/*==============================================================================
 15. P3 - BAO CAO SO LUOT CHECK-IN THEO KHUNG GIO/CHI NHANH
    Day la so luot check-in, KHONG phai % lap day phong.
==============================================================================*/
DECLARE @NgayBaoCao DATE = '2026-10-15';
DECLARE @MaCN_BaoCao INT = 3;

SELECT
    CASE
        WHEN CONVERT(TIME(0), ci.ThoiGianVao) >= '06:00'
         AND CONVERT(TIME(0), ci.ThoiGianVao) <  '09:00' THEN N'06:00-09:00'
        WHEN CONVERT(TIME(0), ci.ThoiGianVao) >= '09:00'
         AND CONVERT(TIME(0), ci.ThoiGianVao) <  '16:00' THEN N'09:00-16:00'
        WHEN CONVERT(TIME(0), ci.ThoiGianVao) >= '16:00'
         AND CONVERT(TIME(0), ci.ThoiGianVao) <  '22:00' THEN N'16:00-22:00'
        ELSE N'Ngoai khung gio'
    END AS KhungGio,
    COUNT_BIG(*) AS SoLuotCheckIn,
    COUNT(DISTINCT ci.MaHV) AS SoHoiVien
FROM dbo.CHECK_IN AS ci
INNER JOIN dbo.THIET_BI AS tb ON tb.MaTB = ci.MaTB
WHERE tb.MaCN = @MaCN_BaoCao
  AND ci.ThoiGianVao >= CONVERT(DATETIME2(0), @NgayBaoCao)
  AND ci.ThoiGianVao < DATEADD(DAY, 1, CONVERT(DATETIME2(0), @NgayBaoCao))
GROUP BY
    CASE
        WHEN CONVERT(TIME(0), ci.ThoiGianVao) >= '06:00'
         AND CONVERT(TIME(0), ci.ThoiGianVao) <  '09:00' THEN N'06:00-09:00'
        WHEN CONVERT(TIME(0), ci.ThoiGianVao) >= '09:00'
         AND CONVERT(TIME(0), ci.ThoiGianVao) <  '16:00' THEN N'09:00-16:00'
        WHEN CONVERT(TIME(0), ci.ThoiGianVao) >= '16:00'
         AND CONVERT(TIME(0), ci.ThoiGianVao) <  '22:00' THEN N'16:00-22:00'
        ELSE N'Ngoai khung gio'
    END
ORDER BY KhungGio;
GO

/*==============================================================================
 16. THONG KE SO NGUOI DANG HIEN DIEN TAI MOT THOI DIEM
    Chi dung neu ThoiGianRa duoc cap nhat day du. Van khong tinh duoc % lap day.
==============================================================================*/
DECLARE @ThoiDiemThongKe DATETIME2(0) = '2026-10-15T18:00:00';
DECLARE @MaCN_HienDien INT = 3;

SELECT tb.MaCN, COUNT_BIG(*) AS SoNguoiDangHienDien
FROM dbo.CHECK_IN AS ci
INNER JOIN dbo.THIET_BI AS tb ON tb.MaTB = ci.MaTB
WHERE tb.MaCN = @MaCN_HienDien
  AND ci.ThoiGianVao <= @ThoiDiemThongKe
  AND (ci.ThoiGianRa IS NULL OR ci.ThoiGianRa > @ThoiDiemThongKe)
GROUP BY tb.MaCN;
GO

/*==============================================================================
 17. KIEM TRA PHAN VUNG VA SO DONG TREN TUNG PARTITION
==============================================================================*/
SELECT
    $PARTITION.PF_CHECK_IN_MONTH(ThoiGianVao) AS SoPartition,
    MIN(ThoiGianVao) AS ThoiGianDau,
    MAX(ThoiGianVao) AS ThoiGianCuoi,
    COUNT_BIG(*) AS SoDong
FROM dbo.CHECK_IN
GROUP BY $PARTITION.PF_CHECK_IN_MONTH(ThoiGianVao)
ORDER BY SoPartition;
GO

SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
GO

/*==============================================================================
 18. KET THUC - CAC GIOI HAN CAN GHI TRONG BAO CAO
  - CHECK_IN khong luu MaCN; loc theo chi nhanh phai JOIN THIET_BI.
  - Khong co MaPhong/SucChuaPhong: khong du co so tinh % lap day phong.
  - Khong co MaYeuCau: chong lap theo MaHV + MaTB + khoang thoi gian chi gan dung.
  - P1 < 50 ms la muc tieu; can do nhieu lan va ghi P50/P95/P99 neu kiem thu tai.
  - P3-A/B/C cho thay tac dong lan luot cua partition va index tren CHECK_IN.
  - P3-D/E cho thay tac dong index tren HOA_DON doi voi doanh thu thang/chi nhanh.
==============================================================================*/
