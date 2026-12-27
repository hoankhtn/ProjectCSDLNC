IF DB_ID(N'FitLifeHub') IS NULL
    EXEC(N'CREATE DATABASE FitLifeHub;');
GO
USE FitLifeHub;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

/* 1. PARTITION CHECK_IN THEO THANG (RANGE RIGHT). Tat ca filegroup dung PRIMARY
      trong ban demo; co the tach filegroup rieng khi trien khai that. */
CREATE PARTITION FUNCTION pf_CheckIn_TheoThang (DATETIME2(0))
AS RANGE RIGHT FOR VALUES
(
  '2025-01-01T00:00:00','2025-02-01T00:00:00','2025-03-01T00:00:00',
  '2025-04-01T00:00:00','2025-05-01T00:00:00','2025-06-01T00:00:00',
  '2025-07-01T00:00:00','2025-08-01T00:00:00','2025-09-01T00:00:00',
  '2025-10-01T00:00:00','2025-11-01T00:00:00','2025-12-01T00:00:00',
  '2026-01-01T00:00:00','2026-02-01T00:00:00','2026-03-01T00:00:00',
  '2026-04-01T00:00:00','2026-05-01T00:00:00','2026-06-01T00:00:00',
  '2026-07-01T00:00:00','2026-08-01T00:00:00','2026-09-01T00:00:00',
  '2026-10-01T00:00:00','2026-11-01T00:00:00','2026-12-01T00:00:00',
  '2027-01-01T00:00:00'
);
GO
CREATE PARTITION SCHEME ps_CheckIn_TheoThang
AS PARTITION pf_CheckIn_TheoThang ALL TO ([PRIMARY]);
GO
-- Thu tuc mo them partition theo thang; can chay truoc khi nap du lieu thang moi.
CREATE PROCEDURE dbo.sp_TaoPartitionCheckInThangMoi
    @NgayDauThang DATE
AS
BEGIN
    SET NOCOUNT ON;
    IF @NgayDauThang IS NULL
        THROW 51082, N'Ngay dau thang khong duoc NULL.', 1;
    IF DAY(@NgayDauThang) <> 1
        THROW 51080, N'Ngay mo partition phai la ngay dau thang.', 1;

    DECLARE @BoundaryExists BIT = 0, @MaxBoundary DATE, @Sql NVARCHAR(MAX);
    SELECT @BoundaryExists = 1
    FROM sys.partition_functions pf
    JOIN sys.partition_range_values prv ON prv.function_id = pf.function_id
    WHERE pf.name = N'pf_CheckIn_TheoThang'
      AND CONVERT(date, prv.value) = @NgayDauThang;
    IF @BoundaryExists = 1
    BEGIN
        SELECT N'Partition boundary da ton tai.' AS KetQua;
        RETURN;
    END;

    SELECT @MaxBoundary = MAX(CONVERT(date, prv.value))
    FROM sys.partition_functions pf
    JOIN sys.partition_range_values prv ON prv.function_id = pf.function_id
    WHERE pf.name = N'pf_CheckIn_TheoThang';
    IF @MaxBoundary IS NOT NULL AND @NgayDauThang <= @MaxBoundary
        THROW 51081, N'Chi bo sung boundary moi sau boundary cuoi cung.', 1;

    SET @Sql = N'ALTER PARTITION SCHEME ps_CheckIn_TheoThang NEXT USED [PRIMARY];'
             + N' ALTER PARTITION FUNCTION pf_CheckIn_TheoThang() SPLIT RANGE (''' + CONVERT(char(10), @NgayDauThang, 23) + N''');';
    EXEC sys.sp_executesql @Sql;
    SELECT N'Da mo partition thang moi.' AS KetQua;
END;
GO

/* 2. CAC BANG DANH MUC VA NGHIEP VU CO KICH THUOC VUA */
CREATE TABLE dbo.CHI_NHANH
(
    MaCN INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_CHI_NHANH PRIMARY KEY,
    TenCN NVARCHAR(100) NOT NULL,
    DiaChi NVARCHAR(255) NULL,
    SDT VARCHAR(15) NULL,
    GioMoCua TIME(0) NULL,
    GioDongCua TIME(0) NULL,
    CONSTRAINT CK_CHI_NHANH_Gio CHECK (GioMoCua IS NULL OR GioDongCua IS NULL OR GioDongCua > GioMoCua)
);
GO
CREATE TABLE dbo.HANG_HOI_VIEN
(
    MaHang INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HANG_HOI_VIEN PRIMARY KEY,
    TenHang NVARCHAR(50) NOT NULL,
    NguongChiTieuToiThieu DECIMAL(18,2) NOT NULL CONSTRAINT DF_HANG_Nguong DEFAULT (0),
    CONSTRAINT CK_HANG_Nguong CHECK (NguongChiTieuToiThieu >= 0)
);
GO
CREATE TABLE dbo.GOI_DICH_VU
(
    MaGoi INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_GOI_DICH_VU PRIMARY KEY,
    TenGoi NVARCHAR(150) NOT NULL,
    LoaiGoi NVARCHAR(50) NULL,
    ThoiHanThang INT NOT NULL,
    SoBuoiPT INT NOT NULL CONSTRAINT DF_GOI_SoBuoiPT DEFAULT (0),
    GiaTien DECIMAL(18,2) NOT NULL,
    TrangThai NVARCHAR(30) NOT NULL,
    NgayTao DATETIME2(0) NOT NULL CONSTRAINT DF_GOI_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT CK_GOI_ThoiHan CHECK (ThoiHanThang > 0),
    CONSTRAINT CK_GOI_SoBuoi CHECK (SoBuoiPT >= 0),
    CONSTRAINT CK_GOI_Gia CHECK (GiaTien >= 0)
);
GO
CREATE TABLE dbo.DICH_VU
(
    MaDV INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_DICH_VU PRIMARY KEY,
    TenDV NVARCHAR(150) NOT NULL,
    LoaiDV NVARCHAR(50) NULL
);
GO
CREATE TABLE dbo.SAN_PHAM
(
    MaSP INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SAN_PHAM PRIMARY KEY,
    MucTonToiThieu INT NOT NULL CONSTRAINT DF_SP_MucTon DEFAULT (0),
    GiaBan DECIMAL(18,2) NOT NULL,
    Loai NVARCHAR(50) NULL,
    TenSP NVARCHAR(150) NOT NULL,
    CONSTRAINT CK_SP_Ton CHECK (MucTonToiThieu >= 0),
    CONSTRAINT CK_SP_Gia CHECK (GiaBan >= 0)
);
GO
CREATE TABLE dbo.NHAN_VIEN
(
    MaNV INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_NHAN_VIEN PRIMARY KEY,
    MaCN INT NOT NULL,
    HoTen NVARCHAR(100) NOT NULL,
    SDT VARCHAR(15) NULL,
    ChucVu NVARCHAR(50) NULL,
    NgayVaoLam DATE NOT NULL,
    TrangThai NVARCHAR(30) NOT NULL,
    LuongCoBan DECIMAL(18,2) NOT NULL CONSTRAINT DF_NV_Luong DEFAULT (0), -- cot cache bo sung
    CONSTRAINT FK_NV_CHI_NHANH FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_NV_Luong CHECK (LuongCoBan >= 0)
);
GO
CREATE TABLE dbo.HOI_VIEN
(
    MaHV INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HOI_VIEN PRIMARY KEY,
    HoTen NVARCHAR(100) NOT NULL,
    SDT VARCHAR(15) NULL,
    Email VARCHAR(254) NULL,
    CCCD VARCHAR(12) NULL,
    GioiTinh NVARCHAR(10) NULL,
    NgaySinh DATE NULL,
    NgayDangKy DATE NOT NULL CONSTRAINT DF_HV_NgayDK DEFAULT (CONVERT(date, GETDATE())),
    TongChiTieu12Thang DECIMAL(18,2) NOT NULL CONSTRAINT DF_HV_ChiTieu12Thang DEFAULT (0),
    MaHang INT NOT NULL CONSTRAINT DF_HV_MaHang DEFAULT (1),
    DiemLoyalty INT NOT NULL CONSTRAINT DF_HV_Diem DEFAULT (0),
    CONSTRAINT FK_HV_HANG FOREIGN KEY (MaHang) REFERENCES dbo.HANG_HOI_VIEN(MaHang),
    CONSTRAINT CK_HV_ChiTieu CHECK (TongChiTieu12Thang >= 0),
    CONSTRAINT CK_HV_Diem CHECK (DiemLoyalty >= 0)
);
GO
CREATE TABLE dbo.HOC_VIEN_GOI_TAP
(
    MaHVGoi INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HOC_VIEN_GOI_TAP PRIMARY KEY,
    MaHV INT NOT NULL,
    MaGoi INT NOT NULL,
    NgayBatDau DATE NOT NULL,
    NgayHetHan DATE NOT NULL,
    SoBuoiPTConLai INT NOT NULL CONSTRAINT DF_HVGOI_SoBuoi DEFAULT (0),
    TrangThai NVARCHAR(30) NOT NULL,
    CONSTRAINT FK_HVGOI_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_HVGOI_GOI FOREIGN KEY (MaGoi) REFERENCES dbo.GOI_DICH_VU(MaGoi),
    CONSTRAINT CK_HVGOI_Ngay CHECK (NgayHetHan >= NgayBatDau),
    CONSTRAINT CK_HVGOI_Buoi CHECK (SoBuoiPTConLai >= 0)
);
GO
CREATE TABLE dbo.CN_DICH_VU
(
    MaCN INT NOT NULL,
    MaDV INT NOT NULL,
    CONSTRAINT PK_CN_DICH_VU PRIMARY KEY (MaCN, MaDV),
    CONSTRAINT FK_CNDV_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT FK_CNDV_DV FOREIGN KEY (MaDV) REFERENCES dbo.DICH_VU(MaDV)
);
GO
CREATE TABLE dbo.THIET_BI
(
    MaTB INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_THIET_BI PRIMARY KEY,
    MaCN INT NOT NULL,
    TenTB NVARCHAR(150) NOT NULL,
    LoaiTB NVARCHAR(50) NULL,
    CONSTRAINT FK_TB_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN)
);
GO
CREATE TABLE dbo.TON_KHO
(
    MaSP INT NOT NULL,
    MaCN INT NOT NULL,
    SoLuongTon INT NOT NULL CONSTRAINT DF_TONKHO_SoLuong DEFAULT (0),
    CONSTRAINT PK_TON_KHO PRIMARY KEY (MaSP, MaCN),
    CONSTRAINT FK_TONKHO_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
    CONSTRAINT FK_TONKHO_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_TONKHO_SoLuong CHECK (SoLuongTon >= 0)
);
GO

/* LICH_HEN_PT giu dung cac cot ngay/ gio tach rieng theo bang vat ly. */
CREATE TABLE dbo.LICH_HEN_PT
(
    MaLH INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LICH_HEN_PT PRIMARY KEY,
    MaPT INT NOT NULL,
    MaHV INT NOT NULL,
    MaCN INT NOT NULL,
    NgayGio DATE NOT NULL,
    GioBatDau TIME(0) NOT NULL,
    GioKetThuc TIME(0) NOT NULL,
    MaHVGoi INT NOT NULL,
    TrangThai NVARCHAR(30) NOT NULL,
    CONSTRAINT FK_LHPT_PT FOREIGN KEY (MaPT) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_LHPT_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_LHPT_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT FK_LHPT_HVGOI FOREIGN KEY (MaHVGoi) REFERENCES dbo.HOC_VIEN_GOI_TAP(MaHVGoi),
    CONSTRAINT CK_LHPT_Gio CHECK (GioKetThuc > GioBatDau),
    CONSTRAINT CK_LHPT_TrangThai CHECK (TrangThai IN (N'DaDat',N'DaHoanThanh',N'DaHuy'))
);
GO
CREATE TABLE dbo.HOA_DON
(
    MaHD INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HOA_DON PRIMARY KEY,
    NgayLap DATETIME2(0) NOT NULL CONSTRAINT DF_HD_NgayLap DEFAULT (SYSDATETIME()),
    TongTien DECIMAL(18,2) NOT NULL CONSTRAINT DF_HD_TongTien DEFAULT (0),
    MaHV INT NOT NULL,
    MaNV INT NOT NULL,
    MaCN INT NOT NULL,
    HinhThucThanhToan NVARCHAR(40) NOT NULL,
    CONSTRAINT FK_HD_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_HD_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_HD_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_HD_TongTien CHECK (TongTien >= 0),
    CONSTRAINT CK_HD_HinhThuc CHECK (HinhThucThanhToan IN (N'Tien mat',N'VNPay',N'The'))
);
GO
CREATE TABLE dbo.CHI_TIET_HOA_DON
(
    MaCTHD BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_CHI_TIET_HOA_DON PRIMARY KEY,
    MaHD INT NOT NULL,
    MaGoi INT NULL,
    MaSP INT NULL,
    MaHVGoi INT NULL,
    SoLuong INT NOT NULL CONSTRAINT DF_CTHD_SoLuong DEFAULT (1),
    DonGia DECIMAL(18,2) NOT NULL,
    GiamGia DECIMAL(18,2) NOT NULL CONSTRAINT DF_CTHD_GiamGia DEFAULT (0),
    TongTien DECIMAL(18,2) NOT NULL,
    CONSTRAINT FK_CTHD_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
    CONSTRAINT FK_CTHD_GOI FOREIGN KEY (MaGoi) REFERENCES dbo.GOI_DICH_VU(MaGoi),
    CONSTRAINT FK_CTHD_SP FOREIGN KEY (MaSP) REFERENCES dbo.SAN_PHAM(MaSP),
    CONSTRAINT FK_CTHD_HVGOI FOREIGN KEY (MaHVGoi) REFERENCES dbo.HOC_VIEN_GOI_TAP(MaHVGoi),
    CONSTRAINT CK_CTHD_SoLuong CHECK (SoLuong > 0),
    CONSTRAINT CK_CTHD_LoaiDong CHECK
        ((MaGoi IS NOT NULL AND MaSP IS NULL) OR (MaGoi IS NULL AND MaSP IS NOT NULL)),
    CONSTRAINT CK_CTHD_HVGOI CHECK (MaHVGoi IS NULL OR MaGoi IS NOT NULL),
    CONSTRAINT CK_CTHD_Tien CHECK
        (DonGia >= 0 AND GiamGia >= 0 AND GiamGia <= SoLuong * DonGia
         AND TongTien >= 0 AND TongTien = SoLuong * DonGia - GiamGia)
);
GO
CREATE TABLE dbo.LICH_SU_DIEM
(
    MaLS INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LICH_SU_DIEM PRIMARY KEY,
    ThoiDiem DATETIME2(0) NOT NULL CONSTRAINT DF_LSDiem_ThoiDiem DEFAULT (SYSDATETIME()),
    DiemCong INT NOT NULL,
    MaHD INT NULL,
    MaHV INT NOT NULL,
    CONSTRAINT FK_LSDiem_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
    CONSTRAINT FK_LSDiem_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT CK_LSDiem_Diem CHECK (DiemCong >= 0)
);
GO
CREATE TABLE dbo.NHAT_KY_DOI_SOAT
(
    MaLog BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_NHAT_KY_DOI_SOAT PRIMARY KEY,
    MaHV INT NOT NULL,
    ThoiDiem DATETIME2(0) NOT NULL CONSTRAINT DF_NKDS_ThoiDiem DEFAULT (SYSDATETIME()),
    ChiTieuCu DECIMAL(18,2) NOT NULL,
    ChiTieuMoi DECIMAL(18,2) NOT NULL,
    DiemCu INT NOT NULL,
    DiemMoi INT NOT NULL,
    MaHangCu INT NOT NULL,
    MaHangMoi INT NOT NULL,
    CONSTRAINT FK_NKDS_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_NKDS_HangCu FOREIGN KEY (MaHangCu) REFERENCES dbo.HANG_HOI_VIEN(MaHang),
    CONSTRAINT FK_NKDS_HangMoi FOREIGN KEY (MaHangMoi) REFERENCES dbo.HANG_HOI_VIEN(MaHang)
);
GO

/* CHECK_IN duoc partition theo ThoiGianVao. MaCN la cot mo rong de seek theo CN. */
CREATE TABLE dbo.CHECK_IN
(
    MaCheckIn INT IDENTITY(1,1) NOT NULL,
    MaHV INT NOT NULL,
    MaTB INT NOT NULL,
    MaCN INT NOT NULL, -- cot mo rong, trigger kiem tra khop voi THIET_BI.MaCN
    ThoiGianVao DATETIME2(0) NOT NULL CONSTRAINT DF_CHECKIN_Vao DEFAULT (SYSDATETIME()),
    ThoiGianRa DATETIME2(0) NULL,
    CONSTRAINT FK_CHECKIN_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_CHECKIN_TB FOREIGN KEY (MaTB) REFERENCES dbo.THIET_BI(MaTB),
    CONSTRAINT FK_CHECKIN_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_CHECKIN_ThoiGian CHECK (ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao)
) ON ps_CheckIn_TheoThang(ThoiGianVao);
GO
ALTER TABLE dbo.CHECK_IN ADD CONSTRAINT PK_CHECK_IN PRIMARY KEY NONCLUSTERED (MaCheckIn) ON [PRIMARY];
GO
CREATE UNIQUE CLUSTERED INDEX CX_CHECK_IN_ThoiGianVao
ON dbo.CHECK_IN(ThoiGianVao, MaCheckIn)
ON ps_CheckIn_TheoThang(ThoiGianVao);
GO
CREATE UNIQUE INDEX UX_CHECKIN_HV_MO ON dbo.CHECK_IN(MaHV)
WHERE ThoiGianRa IS NULL ON [PRIMARY];
GO

/* Phong tap va thoi gian su dung phong de tinh ty le lap day thuc. */
CREATE TABLE dbo.PHONG_TAP
(
    MaPhong INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PHONG_TAP PRIMARY KEY,
    MaCN INT NOT NULL,
    SoPhong TINYINT NOT NULL,
    TenPhong NVARCHAR(100) NOT NULL,
    SucChua INT NOT NULL,
    CONSTRAINT FK_PHONG_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT UQ_PHONG_CN_SoPhong UNIQUE (MaCN, SoPhong),
    CONSTRAINT CK_PHONG_SucChua CHECK (SucChua > 0)
);
GO
CREATE TABLE dbo.LUOT_SU_DUNG_PHONG
(
    MaLuot BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LUOT_SU_DUNG_PHONG PRIMARY KEY,
    MaCheckIn INT NOT NULL,
    MaPhong INT NOT NULL,
    MaHV INT NOT NULL,
    ThoiGianVao DATETIME2(0) NOT NULL,
    ThoiGianRa DATETIME2(0) NULL,
    CONSTRAINT UQ_LSDP_MaCheckIn UNIQUE (MaCheckIn),
    CONSTRAINT FK_LSDP_CheckIn FOREIGN KEY (MaCheckIn) REFERENCES dbo.CHECK_IN(MaCheckIn),
    CONSTRAINT FK_LSDP_Phong FOREIGN KEY (MaPhong) REFERENCES dbo.PHONG_TAP(MaPhong),
    CONSTRAINT FK_LSDP_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT CK_LSDP_ThoiGian CHECK (ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao)
);
GO

/* Lich su luong, cong tac va hoa hong */
CREATE TABLE dbo.LICH_SU_LUONG
(
    MaNV INT NOT NULL,
    NgayHieuLuc DATE NOT NULL,
    MucLuong DECIMAL(18,2) NOT NULL,
    NgayHetHieuLuc DATE NULL,
    CONSTRAINT PK_LICH_SU_LUONG PRIMARY KEY (MaNV, NgayHieuLuc),
    CONSTRAINT FK_LSL_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT CK_LSL_Luong CHECK (MucLuong >= 0),
    CONSTRAINT CK_LSL_Ngay CHECK (NgayHetHieuLuc IS NULL OR NgayHetHieuLuc >= NgayHieuLuc)
);
GO
CREATE TABLE dbo.LICH_SU_CONG_TAC
(
    MaNV INT NOT NULL,
    NgayBatDau DATE NOT NULL,
    MaCN INT NOT NULL,
    ChucVu NVARCHAR(50) NULL,
    NgayKetThuc DATE NULL,
    CONSTRAINT PK_LICH_SU_CONG_TAC PRIMARY KEY (MaNV, NgayBatDau),
    CONSTRAINT FK_LSCT_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_LSCT_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_LSCT_Ngay CHECK (NgayKetThuc IS NULL OR NgayKetThuc >= NgayBatDau)
);
GO
CREATE TABLE dbo.BANG_LUONG_THANG
(
    MaNV INT NOT NULL,
    Thang TINYINT NOT NULL,
    Nam SMALLINT NOT NULL,
    LuongCoBan DECIMAL(18,2) NOT NULL,
    TongHoaHong DECIMAL(18,2) NOT NULL CONSTRAINT DF_BLT_HoaHong DEFAULT (0),
    TongThucLanh DECIMAL(18,2) NOT NULL,
    CONSTRAINT PK_BANG_LUONG_THANG PRIMARY KEY (MaNV, Thang, Nam),
    CONSTRAINT FK_BLT_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT CK_BLT_Thang CHECK (Thang BETWEEN 1 AND 12),
    CONSTRAINT CK_BLT_Tien CHECK (LuongCoBan >= 0 AND TongHoaHong >= 0 AND TongThucLanh >= 0)
);
GO
CREATE TABLE dbo.HOA_HONG_PT
(
    MaChinhSach INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HOA_HONG_PT PRIMARY KEY,
    MucHoaHongBuoi DECIMAL(18,2) NOT NULL,
    NgayHieuLuc DATE NOT NULL,
    NgayHetHieuLuc DATE NULL,
    CONSTRAINT CK_HHPT_Muc CHECK (MucHoaHongBuoi >= 0),
    CONSTRAINT CK_HHPT_Ngay CHECK (NgayHetHieuLuc IS NULL OR NgayHetHieuLuc >= NgayHieuLuc)
);
GO
CREATE TABLE dbo.CHI_TIET_HOA_HONG
(
    MaNV INT NOT NULL,
    Thang TINYINT NOT NULL,
    Nam SMALLINT NOT NULL,
    MaCN INT NOT NULL,
    MaChinhSach INT NOT NULL,
    SoBuoi INT NOT NULL,
    DonGia DECIMAL(18,2) NOT NULL,
    ThanhTien DECIMAL(18,2) NOT NULL,
    CONSTRAINT PK_CHI_TIET_HOA_HONG PRIMARY KEY (MaNV, Thang, Nam, MaCN, MaChinhSach),
    CONSTRAINT FK_CTHH_BLT FOREIGN KEY (MaNV, Thang, Nam) REFERENCES dbo.BANG_LUONG_THANG(MaNV, Thang, Nam),
    CONSTRAINT FK_CTHH_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT FK_CTHH_HH FOREIGN KEY (MaChinhSach) REFERENCES dbo.HOA_HONG_PT(MaChinhSach),
    CONSTRAINT CK_CTHH_SoBuoi CHECK (SoBuoi >= 0),
    CONSTRAINT CK_CTHH_Tien CHECK (DonGia >= 0 AND ThanhTien >= 0)
);
GO

/* Bang tong hop doanh thu ngay theo chi nhanh - bo sung theo Van de 3. */
CREATE TABLE dbo.TH_DOANH_THU_NGAY
(
    Ngay DATE NOT NULL,
    MaCN INT NOT NULL,
    SoHoaDon INT NOT NULL CONSTRAINT DF_TDT_SoHD DEFAULT (0),
    DoanhThu DECIMAL(18,2) NOT NULL CONSTRAINT DF_TDT_DoanhThu DEFAULT (0),
    CONSTRAINT PK_TH_DOANH_THU_NGAY PRIMARY KEY (Ngay, MaCN),
    CONSTRAINT FK_TDT_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_TDT_SoHD CHECK (SoHoaDon >= 0),
    CONSTRAINT CK_TDT_DoanhThu CHECK (DoanhThu >= 0)
);
GO

/* 3. INDEX THEO CAC VAN DE CUA BAO CAO */
CREATE UNIQUE INDEX UX_HOI_VIEN_Email_NotNull ON dbo.HOI_VIEN(Email) WHERE Email IS NOT NULL;
CREATE UNIQUE INDEX UX_HOI_VIEN_CCCD_NotNull ON dbo.HOI_VIEN(CCCD) WHERE CCCD IS NOT NULL;
CREATE INDEX IX_HOI_VIEN_MaHang ON dbo.HOI_VIEN(MaHang);
CREATE INDEX IX_LSDiem_MaHV_ThoiDiem ON dbo.LICH_SU_DIEM(MaHV, ThoiDiem DESC) INCLUDE (DiemCong, MaHD);
CREATE UNIQUE INDEX UX_LSDiem_MaHD ON dbo.LICH_SU_DIEM(MaHD) WHERE MaHD IS NOT NULL;
CREATE INDEX IX_CTHD_MaHD ON dbo.CHI_TIET_HOA_DON(MaHD) INCLUDE (MaGoi, MaSP, MaHVGoi, SoLuong, DonGia, GiamGia, TongTien);
CREATE UNIQUE INDEX UX_CTHD_MaHVGoi ON dbo.CHI_TIET_HOA_DON(MaHVGoi) WHERE MaHVGoi IS NOT NULL;
GO
-- P1: filtered covering index phuc vu xac thuc goi con hieu luc khi check-in.
CREATE INDEX IX_HVGoi_CheckIn ON dbo.HOC_VIEN_GOI_TAP(MaHV, NgayHetHan)
INCLUDE (MaGoi, NgayBatDau, SoBuoiPTConLai)
WHERE TrangThai = N'ConHieuLuc';
GO
-- KB8: sap het han trong 7 ngay, khong dung DATEDIFF tren cot.
CREATE INDEX IX_HV_GOI_TAP_SapHetHan ON dbo.HOC_VIEN_GOI_TAP(NgayHetHan, SoBuoiPTConLai)
INCLUDE (MaHV, MaGoi, NgayBatDau)
WHERE TrangThai = N'ConHieuLuc';
GO
-- P2: hai chieu tra cuu/lich su cua PT va hoi vien.
CREATE INDEX IX_LICH_HEN_PT_MaPT_ThoiGian ON dbo.LICH_HEN_PT(MaPT, NgayGio, GioBatDau)
INCLUDE (MaHV, MaCN, GioKetThuc, TrangThai);
CREATE INDEX IX_LICH_HEN_PT_MaHV_ThoiGian ON dbo.LICH_HEN_PT(MaHV, NgayGio DESC, GioBatDau DESC)
INCLUDE (MaPT, MaCN, MaHVGoi, GioKetThuc, TrangThai);
CREATE INDEX IX_LHPT_TrangThai_NgayGio ON dbo.LICH_HEN_PT(TrangThai, NgayGio)
INCLUDE (MaPT, MaCN, MaHVGoi, GioBatDau, GioKetThuc);
CREATE UNIQUE INDEX UX_LICH_HEN_PT_NoDoubleBooking ON dbo.LICH_HEN_PT(MaPT, NgayGio, GioBatDau)
WHERE TrangThai IN (N'DaDat', N'DaHoanThanh');
GO
-- P3: aligned index; ThoiGianVao phai nam trong key de can hang voi partition.
CREATE INDEX IX_CHECKIN_CN_TIME ON dbo.CHECK_IN(MaCN, ThoiGianVao)
INCLUDE (MaHV, MaTB, ThoiGianRa)
ON ps_CheckIn_TheoThang(ThoiGianVao);
CREATE INDEX IX_CHECKIN_HV_MO ON dbo.CHECK_IN(MaHV, ThoiGianVao DESC)
INCLUDE (MaTB, MaCN, ThoiGianRa)
WHERE ThoiGianRa IS NULL
ON ps_CheckIn_TheoThang(ThoiGianVao);
CREATE INDEX IX_LUOT_PHONG_MaPhong_ThoiGian ON dbo.LUOT_SU_DUNG_PHONG(MaPhong, ThoiGianVao)
INCLUDE (MaHV, ThoiGianRa);
CREATE INDEX IX_LUOT_PHONG_DangSuDung ON dbo.LUOT_SU_DUNG_PHONG(MaPhong)
INCLUDE (MaHV, ThoiGianVao) WHERE ThoiGianRa IS NULL;
GO
CREATE INDEX IX_LSCT_MACN_THOIGIAN ON dbo.LICH_SU_CONG_TAC(MaCN, NgayBatDau)
INCLUDE (MaNV, NgayKetThuc, ChucVu);
CREATE UNIQUE INDEX UQ_LSCT_MOT_GIAI_DOAN_MO ON dbo.LICH_SU_CONG_TAC(MaNV)
WHERE NgayKetThuc IS NULL;
CREATE INDEX IX_LSL_MaNV_Ngay ON dbo.LICH_SU_LUONG(MaNV, NgayHieuLuc DESC)
INCLUDE (MucLuong, NgayHetHieuLuc);
CREATE UNIQUE INDEX UQ_LSL_MOT_MUC_LUONG_MO ON dbo.LICH_SU_LUONG(MaNV)
WHERE NgayHetHieuLuc IS NULL;
CREATE INDEX IX_NV_MACN_CHUCVU ON dbo.NHAN_VIEN(MaCN, ChucVu)
INCLUDE (HoTen, SDT, TrangThai);
CREATE INDEX IX_CTHH_KY_CN ON dbo.CHI_TIET_HOA_HONG(Nam, Thang, MaCN)
INCLUDE (MaNV, SoBuoi, ThanhTien);
CREATE INDEX IX_HD_Ngay_CN ON dbo.HOA_DON(NgayLap, MaCN) INCLUDE (MaHV, TongTien);
CREATE INDEX IX_HD_MaHV_NgayLap ON dbo.HOA_DON(MaHV, NgayLap) INCLUDE (TongTien);
CREATE UNIQUE INDEX UQ_HHPT_MOT_CHINH_SACH_MO ON dbo.HOA_HONG_PT(NgayHetHieuLuc)
WHERE NgayHetHieuLuc IS NULL;
GO

/* 4. FUNCTIONS: tra cuu lich su tai mot thoi diem */
CREATE FUNCTION dbo.fn_ChiNhanhTaiThoiDiem
(
    @MaNV INT,
    @Ngay DATE
)
RETURNS TABLE
AS
RETURN
(
    SELECT TOP (1) MaCN, ChucVu
    FROM dbo.LICH_SU_CONG_TAC
    WHERE MaNV = @MaNV
      AND NgayBatDau <= @Ngay
      AND (NgayKetThuc IS NULL OR NgayKetThuc >= @Ngay)
    ORDER BY NgayBatDau DESC
);
GO
CREATE FUNCTION dbo.fn_LuongTaiNgay
(
    @MaNV INT,
    @Ngay DATE
)
RETURNS TABLE
AS
RETURN
(
    SELECT TOP (1) MucLuong
    FROM dbo.LICH_SU_LUONG
    WHERE MaNV = @MaNV
      AND NgayHieuLuc <= @Ngay
      AND (NgayHetHieuLuc IS NULL OR NgayHetHieuLuc >= @Ngay)
    ORDER BY NgayHieuLuc DESC
);
GO
CREATE FUNCTION dbo.fn_MucHoaHongTaiThoiDiem
(
    @Ngay DATE
)
RETURNS TABLE
AS
RETURN
(
    SELECT TOP (1) MaChinhSach, MucHoaHongBuoi
    FROM dbo.HOA_HONG_PT
    WHERE NgayHieuLuc <= @Ngay
      AND (NgayHetHieuLuc IS NULL OR NgayHetHieuLuc >= @Ngay)
    ORDER BY NgayHieuLuc DESC, MaChinhSach DESC
);
GO

/* 5. TRIGGERS: chan du lieu sai ke ca khi INSERT truc tiep */
CREATE TRIGGER dbo.trg_CHECK_IN_Validate
ON dbo.CHECK_IN
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.THIET_BI tb ON tb.MaTB = i.MaTB
        WHERE i.MaCN <> tb.MaCN
           OR (i.ThoiGianRa IS NOT NULL AND i.ThoiGianRa < i.ThoiGianVao)
    )
    BEGIN
        RAISERROR(N'MaCN cua CHECK_IN phai trung voi chi nhanh cua THIET_BI; thoi gian ra khong hop le.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_LICH_HEN_PT_Insert_Validate
ON dbo.LICH_HEN_PT
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    -- Khoa theo PT/ngay ngay ca khi co lenh INSERT truc tiep khong qua stored procedure.
    DECLARE @LockPT INT, @LockNgay DATE, @LockResult INT, @LockResource NVARCHAR(255);
    DECLARE cur_LICH_HEN_LOCK CURSOR LOCAL FAST_FORWARD FOR
        SELECT DISTINCT MaPT,NgayGio FROM inserted ORDER BY MaPT,NgayGio;
    OPEN cur_LICH_HEN_LOCK;
    FETCH NEXT FROM cur_LICH_HEN_LOCK INTO @LockPT,@LockNgay;
    WHILE @@FETCH_STATUS=0
    BEGIN
        SET @LockResource=CONCAT(N'FITLIFE_PT_',@LockPT,N'_',CONVERT(char(8),@LockNgay,112));
        EXEC @LockResult=sys.sp_getapplock
            @Resource=@LockResource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
        IF @LockResult<0
        BEGIN
            CLOSE cur_LICH_HEN_LOCK;
            DEALLOCATE cur_LICH_HEN_LOCK;
            RAISERROR(N'Khong lay duoc khoa tranh trung lich PT.',16,1);
            ROLLBACK TRANSACTION;
            RETURN;
        END;
        FETCH NEXT FROM cur_LICH_HEN_LOCK INTO @LockPT,@LockNgay;
    END;
    CLOSE cur_LICH_HEN_LOCK;
    DEALLOCATE cur_LICH_HEN_LOCK;

    -- Chi nhanh tren lich phai la chi nhanh PT cong tac tai ngay day.
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        OUTER APPLY dbo.fn_ChiNhanhTaiThoiDiem(i.MaPT, i.NgayGio) cn
        WHERE cn.MaCN IS NULL OR cn.MaCN <> i.MaCN OR ISNULL(cn.ChucVu,N'') NOT LIKE N'PT%'
    )
    BEGIN
        RAISERROR(N'Lich hen phai dung chi nhanh ma PT cong tac tai ngay hen.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    -- Lich hen phai dung goi PT cua chinh hoi vien va nam trong thoi han goi.
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        LEFT JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi = i.MaHVGoi
        LEFT JOIN dbo.GOI_DICH_VU g ON g.MaGoi = hvgt.MaGoi
        WHERE hvgt.MaHVGoi IS NULL
           OR hvgt.MaHV <> i.MaHV
           OR g.SoBuoiPT <= 0
           OR i.NgayGio < hvgt.NgayBatDau
           OR i.NgayGio > hvgt.NgayHetHan
    )
    BEGIN
        RAISERROR(N'Lich hen phai gan voi goi PT hop le cua dung hoi vien va nam trong han goi.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    -- Kiem tra giao nhau khoang thoi gian, khong chi trung gio bat dau.
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.LICH_HEN_PT x
          ON x.MaPT = i.MaPT
         AND x.MaLH <> i.MaLH
         AND x.TrangThai IN (N'DaDat', N'DaHoanThanh')
         AND i.TrangThai IN (N'DaDat', N'DaHoanThanh')
         AND DATEADD(SECOND, DATEDIFF(SECOND, CONVERT(time(0),'00:00:00'), i.GioBatDau), CAST(i.NgayGio AS datetime2(0)))
             < DATEADD(SECOND, DATEDIFF(SECOND, CONVERT(time(0),'00:00:00'), x.GioKetThuc), CAST(x.NgayGio AS datetime2(0)))
         AND DATEADD(SECOND, DATEDIFF(SECOND, CONVERT(time(0),'00:00:00'), i.GioKetThuc), CAST(i.NgayGio AS datetime2(0)))
             > DATEADD(SECOND, DATEDIFF(SECOND, CONVERT(time(0),'00:00:00'), x.GioBatDau), CAST(x.NgayGio AS datetime2(0)))
    )
    BEGIN
        RAISERROR(N'Khung gio PT bi trung/chong lan voi lich da dat hoac da hoan thanh.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_LSCT_ChongLan
ON dbo.LICH_SU_CONG_TAC
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @MaNVLock INT,@LockResult INT,@LockResource NVARCHAR(255);
    DECLARE cur_LSCT_LOCK CURSOR LOCAL FAST_FORWARD FOR
        SELECT DISTINCT MaNV FROM inserted ORDER BY MaNV;
    OPEN cur_LSCT_LOCK;
    FETCH NEXT FROM cur_LSCT_LOCK INTO @MaNVLock;
    WHILE @@FETCH_STATUS=0
    BEGIN
        SET @LockResource=CONCAT(N'FITLIFE_LSCT_',@MaNVLock);
        EXEC @LockResult=sys.sp_getapplock
            @Resource=@LockResource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
        IF @LockResult<0
        BEGIN
            CLOSE cur_LSCT_LOCK; DEALLOCATE cur_LSCT_LOCK;
            RAISERROR(N'Khong lay duoc khoa lich su cong tac.',16,1);
            ROLLBACK TRANSACTION; RETURN;
        END;
        FETCH NEXT FROM cur_LSCT_LOCK INTO @MaNVLock;
    END;
    CLOSE cur_LSCT_LOCK; DEALLOCATE cur_LSCT_LOCK;
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.LICH_SU_CONG_TAC x
          ON x.MaNV = i.MaNV
         AND x.NgayBatDau <> i.NgayBatDau
         AND i.NgayBatDau <= ISNULL(x.NgayKetThuc, CONVERT(date,'99991231'))
         AND x.NgayBatDau <= ISNULL(i.NgayKetThuc, CONVERT(date,'99991231'))
    )
    BEGIN
        RAISERROR(N'Lich su cong tac bi chong lan khoang thoi gian.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_LSL_ChongLan
ON dbo.LICH_SU_LUONG
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @MaNVLock INT,@LockResult INT,@LockResource NVARCHAR(255);
    DECLARE cur_LSL_LOCK CURSOR LOCAL FAST_FORWARD FOR
        SELECT DISTINCT MaNV FROM inserted ORDER BY MaNV;
    OPEN cur_LSL_LOCK;
    FETCH NEXT FROM cur_LSL_LOCK INTO @MaNVLock;
    WHILE @@FETCH_STATUS=0
    BEGIN
        SET @LockResource=CONCAT(N'FITLIFE_LSL_',@MaNVLock);
        EXEC @LockResult=sys.sp_getapplock
            @Resource=@LockResource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
        IF @LockResult<0
        BEGIN
            CLOSE cur_LSL_LOCK; DEALLOCATE cur_LSL_LOCK;
            RAISERROR(N'Khong lay duoc khoa lich su luong.',16,1);
            ROLLBACK TRANSACTION; RETURN;
        END;
        FETCH NEXT FROM cur_LSL_LOCK INTO @MaNVLock;
    END;
    CLOSE cur_LSL_LOCK; DEALLOCATE cur_LSL_LOCK;
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.LICH_SU_LUONG x
          ON x.MaNV = i.MaNV
         AND x.NgayHieuLuc <> i.NgayHieuLuc
         AND i.NgayHieuLuc <= ISNULL(x.NgayHetHieuLuc, CONVERT(date,'99991231'))
         AND x.NgayHieuLuc <= ISNULL(i.NgayHetHieuLuc, CONVERT(date,'99991231'))
    )
    BEGIN
        RAISERROR(N'Lich su luong bi chong lan khoang hieu luc.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_HHPT_ChongLan
ON dbo.HOA_HONG_PT
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @LockResult INT;
    EXEC @LockResult=sys.sp_getapplock
        @Resource=N'FITLIFE_HHPT_POLICY',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @LockResult<0
    BEGIN
        RAISERROR(N'Khong lay duoc khoa chinh sach hoa hong.',16,1);
        ROLLBACK TRANSACTION; RETURN;
    END;
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.HOA_HONG_PT x
          ON x.MaChinhSach <> i.MaChinhSach
         AND i.NgayHieuLuc <= ISNULL(x.NgayHetHieuLuc, CONVERT(date,'99991231'))
         AND x.NgayHieuLuc <= ISNULL(i.NgayHetHieuLuc, CONVERT(date,'99991231'))
    )
    BEGIN
        RAISERROR(N'Khoang hieu luc chinh sach hoa hong bi chong lan.',16,1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_LUOT_SU_DUNG_PHONG_Validate
ON dbo.LUOT_SU_DUNG_PHONG
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.CHECK_IN ci ON ci.MaCheckIn = i.MaCheckIn
        JOIN dbo.PHONG_TAP p ON p.MaPhong = i.MaPhong
        WHERE i.MaHV <> ci.MaHV
           OR p.MaCN <> ci.MaCN
           OR i.ThoiGianVao < ci.ThoiGianVao
           OR (ci.ThoiGianRa IS NOT NULL AND i.ThoiGianRa IS NOT NULL AND i.ThoiGianRa > ci.ThoiGianRa)
    )
    BEGIN
        RAISERROR(N'Lich su su dung phong phai khop hoi vien, chi nhanh va khoang thoi gian CHECK_IN.',16,1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_CTHD_CapNhatTongHoaDon
ON dbo.CHI_TIET_HOA_DON
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    ;WITH HD AS
    (
        SELECT MaHD FROM inserted
        UNION
        SELECT MaHD FROM deleted
    ), T AS
    (
        SELECT c.MaHD, SUM(c.TongTien) AS TongTien
        FROM dbo.CHI_TIET_HOA_DON c
        JOIN HD h ON h.MaHD = c.MaHD
        GROUP BY c.MaHD
    )
    UPDATE h
       SET h.TongTien = ISNULL(t.TongTien, 0)
    FROM dbo.HOA_DON h
    JOIN HD d ON d.MaHD = h.MaHD
    LEFT JOIN T t ON t.MaHD = h.MaHD;
END;
GO
CREATE TRIGGER dbo.trg_CTHD_KiemTraGoiVaHoiVien
ON dbo.CHI_TIET_HOA_DON
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        JOIN dbo.HOA_DON hd ON hd.MaHD=i.MaHD
        LEFT JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi=i.MaHVGoi
        WHERE (i.MaGoi IS NOT NULL AND i.MaHVGoi IS NOT NULL
               AND (hvgt.MaHVGoi IS NULL OR hvgt.MaGoi<>i.MaGoi OR hvgt.MaHV<>hd.MaHV))
           OR (i.MaGoi IS NOT NULL AND i.MaHVGoi IS NULL)
           OR (i.MaSP IS NOT NULL AND i.MaHVGoi IS NOT NULL)
    )
    BEGIN
        RAISERROR(N'Dong goi phai co MaHVGoi dung hoi vien; dong san pham khong duoc gan MaHVGoi.',16,1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO
CREATE TRIGGER dbo.trg_LICH_SU_DIEM_CongDiem
ON dbo.LICH_SU_DIEM
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    ;WITH D AS
    (
        SELECT MaHV, SUM(DiemCong) AS DeltaDiem FROM inserted GROUP BY MaHV
        UNION ALL
        SELECT MaHV, -SUM(DiemCong) AS DeltaDiem FROM deleted GROUP BY MaHV
    ), S AS
    (
        SELECT MaHV, SUM(DeltaDiem) AS DeltaDiem FROM D GROUP BY MaHV
    )
    UPDATE hv
       SET DiemLoyalty = CASE WHEN hv.DiemLoyalty + s.DeltaDiem < 0 THEN 0 ELSE hv.DiemLoyalty + s.DeltaDiem END
    FROM dbo.HOI_VIEN hv
    JOIN S s ON s.MaHV = hv.MaHV;
END;
GO

/* 6. STORED PROCEDURES - CAC GIAO DICH NGHIEP VU */
CREATE PROCEDURE dbo.sp_CheckIn_HoiVien
    @MaHV INT,
    @MaTB INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @MaCN INT, @Now DATETIME2(0) = SYSDATETIME(), @MaCheckIn INT, @LockResult INT,
            @LockResource NVARCHAR(255) = CONCAT(N'FITLIFE_CHECKIN_HV_', @MaHV);

    BEGIN TRY
        BEGIN TRANSACTION;
        -- Tuan tu hoa thao tac check-in cua cung mot hoi vien; giu transaction ngan.
        EXEC @LockResult = sys.sp_getapplock
            @Resource = @LockResource,
            @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 10000;
        IF @LockResult < 0 THROW 51000, N'Khong lay duoc khoa check-in cua hoi vien.', 1;
        SELECT @MaCN = MaCN FROM dbo.THIET_BI WITH (READCOMMITTEDLOCK) WHERE MaTB = @MaTB;
        IF @MaCN IS NULL THROW 51001, N'Thiet bi khong ton tai.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE MaHV = @MaHV)
            THROW 51002, N'Hoi vien khong ton tai.', 1;
        IF NOT EXISTS
        (
            SELECT 1
            FROM dbo.HOC_VIEN_GOI_TAP WITH (READCOMMITTEDLOCK)
            WHERE MaHV = @MaHV
              AND TrangThai = N'ConHieuLuc'
              AND NgayBatDau <= CONVERT(date, @Now)
              AND NgayHetHan >= CONVERT(date, @Now)
        ) THROW 51003, N'Hoi vien khong co goi tap con hieu luc.', 1;
        IF EXISTS (SELECT 1 FROM dbo.CHECK_IN WHERE MaHV = @MaHV AND ThoiGianRa IS NULL)
            THROW 51004, N'Hoi vien dang co mot luot check-in chua check-out.', 1;

        INSERT dbo.CHECK_IN(MaHV, MaTB, MaCN, ThoiGianVao)
        VALUES (@MaHV, @MaTB, @MaCN, @Now);
        SET @MaCheckIn = CONVERT(INT, SCOPE_IDENTITY());
        COMMIT TRANSACTION;
        SELECT @MaCheckIn AS MaCheckIn, @MaCN AS MaCN, @Now AS ThoiGianVao,
               N'Check-in thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- Ghi nhan hoi vien bat dau tap trong phong; tach khoi check-in tai cong de khong tang do tre P1.
CREATE PROCEDURE dbo.sp_BatDauSuDungPhong
    @MaCheckIn INT,
    @MaPhong INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @MaHV INT, @MaCN INT, @ThoiGianCheckIn DATETIME2(0), @ThoiGianRa DATETIME2(0),
            @SucChua INT, @SoNguoi BIGINT, @Now DATETIME2(0) = SYSDATETIME(),
            @LockResult INT, @LockResource NVARCHAR(255);
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @MaHV=MaHV, @MaCN=MaCN, @ThoiGianCheckIn=ThoiGianVao, @ThoiGianRa=ThoiGianRa
        FROM dbo.CHECK_IN WITH (UPDLOCK,HOLDLOCK)
        WHERE MaCheckIn=@MaCheckIn;
        IF @ThoiGianCheckIn IS NULL THROW 51090,N'Khong tim thay luot check-in.',1;
        IF @ThoiGianRa IS NOT NULL THROW 51091,N'Luot check-in da ket thuc.',1;
        IF EXISTS (SELECT 1 FROM dbo.LUOT_SU_DUNG_PHONG WHERE MaCheckIn=@MaCheckIn)
            THROW 51092,N'Luot check-in nay da duoc gan phong.',1;

        SELECT @SucChua= p.SucChua
        FROM dbo.PHONG_TAP p
        WHERE p.MaPhong=@MaPhong AND p.MaCN=@MaCN;
        IF @SucChua IS NULL THROW 51093,N'Phong khong thuoc chi nhanh cua luot check-in.',1;

        SET @LockResource=CONCAT(N'FITLIFE_ROOM_',@MaPhong);
        EXEC @LockResult=sys.sp_getapplock
            @Resource=@LockResource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
        IF @LockResult<0 THROW 51094,N'Khong lay duoc khoa suc chua phong.',1;
        SELECT @SoNguoi=COUNT_BIG(*)
        FROM dbo.LUOT_SU_DUNG_PHONG
        WHERE MaPhong=@MaPhong AND ThoiGianRa IS NULL;
        IF @SoNguoi>=@SucChua THROW 51095,N'Phong da dat suc chua.',1;

        INSERT dbo.LUOT_SU_DUNG_PHONG(MaCheckIn,MaPhong,MaHV,ThoiGianVao)
        VALUES(@MaCheckIn,@MaPhong,@MaHV,@Now);
        COMMIT TRANSACTION;
        SELECT @MaCheckIn AS MaCheckIn,@MaPhong AS MaPhong,@Now AS ThoiGianVao,
               N'Da ghi nhan vao phong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_CheckOut_HoiVien
    @MaHV INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @MaCheckIn INT, @Now DATETIME2(0) = SYSDATETIME();
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT TOP (1) @MaCheckIn = MaCheckIn
        FROM dbo.CHECK_IN WITH (UPDLOCK, READPAST, ROWLOCK)
        WHERE MaHV = @MaHV AND ThoiGianRa IS NULL
        ORDER BY ThoiGianVao DESC;
        IF @MaCheckIn IS NULL THROW 51005, N'Khong tim thay luot check-in dang mo.', 1;
        UPDATE dbo.CHECK_IN SET ThoiGianRa = @Now WHERE MaCheckIn = @MaCheckIn;
        UPDATE dbo.LUOT_SU_DUNG_PHONG SET ThoiGianRa = @Now
        WHERE MaCheckIn = @MaCheckIn AND ThoiGianRa IS NULL;
        COMMIT TRANSACTION;
        SELECT @MaCheckIn AS MaCheckIn, @Now AS ThoiGianRa;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_DatLichHenPT
    @MaPT INT,
    @MaHV INT,
    @MaCN INT,
    @NgayGio DATE,
    @GioBatDau TIME(0),
    @GioKetThuc TIME(0),
    @MaHVGoi INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @LockResult INT, @Resource NVARCHAR(255), @NewId INT;
    SET @Resource = CONCAT(N'FITLIFE_PT_', @MaPT, N'_', CONVERT(char(8), @NgayGio, 112));
    IF @GioKetThuc <= @GioBatDau THROW 51010, N'Gio ket thuc phai sau gio bat dau.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;
        EXEC @LockResult = sys.sp_getapplock
            @Resource = @Resource,
            @LockMode = 'Exclusive',
            @LockOwner = 'Transaction',
            @LockTimeout = 10000;
        IF @LockResult < 0 THROW 51011, N'Khong lay duoc khoa tai nguyen PT.', 1;

        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE MaHV = @MaHV)
            THROW 51012, N'Hoi vien khong ton tai.', 1;
        IF NOT EXISTS
        (
            SELECT 1 FROM dbo.NHAN_VIEN
            WHERE MaNV = @MaPT AND ISNULL(ChucVu,N'') LIKE N'PT%' AND TrangThai = N'Dang lam'
        ) THROW 51013, N'Nhan vien khong phai PT dang lam.', 1;
        IF NOT EXISTS
        (
            SELECT 1 FROM dbo.fn_ChiNhanhTaiThoiDiem(@MaPT, @NgayGio)
            WHERE MaCN = @MaCN AND ISNULL(ChucVu,N'') LIKE N'PT%'
        ) THROW 51014, N'PT khong cong tac tai chi nhanh vao ngay da chon.', 1;

        -- Khoa goi PT; neu khong truyen MaHVGoi thi tu chon goi sap het han nhat.
        SELECT TOP (1) @MaHVGoi = hvgt.MaHVGoi
        FROM dbo.HOC_VIEN_GOI_TAP hvgt WITH (UPDLOCK, HOLDLOCK)
        JOIN dbo.GOI_DICH_VU g ON g.MaGoi = hvgt.MaGoi
        WHERE hvgt.MaHV = @MaHV
          AND (@MaHVGoi IS NULL OR hvgt.MaHVGoi = @MaHVGoi)
          AND hvgt.TrangThai = N'ConHieuLuc'
          AND hvgt.NgayBatDau <= @NgayGio AND hvgt.NgayHetHan >= @NgayGio
          AND hvgt.SoBuoiPTConLai > 0
          AND g.SoBuoiPT > 0
        ORDER BY hvgt.NgayHetHan, hvgt.MaHVGoi;
        IF @MaHVGoi IS NULL THROW 51015, N'Hoi vien khong co goi PT con hieu luc/het buoi.', 1;

        IF EXISTS
        (
            SELECT 1 FROM dbo.LICH_HEN_PT WITH (UPDLOCK, HOLDLOCK)
            WHERE MaPT = @MaPT AND TrangThai IN (N'DaDat', N'DaHoanThanh')
              AND NgayGio = @NgayGio
              AND @GioBatDau < GioKetThuc AND @GioKetThuc > GioBatDau
        ) THROW 51016, N'PT da co lich trung khung gio.', 1;

        UPDATE dbo.HOC_VIEN_GOI_TAP
           SET SoBuoiPTConLai = SoBuoiPTConLai - 1
         WHERE MaHVGoi = @MaHVGoi AND MaHV = @MaHV AND SoBuoiPTConLai > 0;
        IF @@ROWCOUNT = 0 THROW 51017, N'Khong the giu buoi PT tu goi da chon.', 1;

        INSERT dbo.LICH_HEN_PT(MaPT, MaHV, MaCN, NgayGio, GioBatDau, GioKetThuc, MaHVGoi, TrangThai)
        VALUES (@MaPT, @MaHV, @MaCN, @NgayGio, @GioBatDau, @GioKetThuc, @MaHVGoi, N'DaDat');
        SET @NewId = CONVERT(INT, SCOPE_IDENTITY());
        COMMIT TRANSACTION;
        SELECT @NewId AS MaLH, @MaHVGoi AS MaHVGoi, N'Dat lich thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_HuyLichHenPT
    @MaLH INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @MaHVGoi INT, @TrangThai NVARCHAR(30);
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @MaHVGoi = MaHVGoi, @TrangThai = TrangThai
        FROM dbo.LICH_HEN_PT WITH (UPDLOCK, HOLDLOCK)
        WHERE MaLH = @MaLH;
        IF @TrangThai IS NULL THROW 51018, N'Lich hen khong ton tai.', 1;
        IF @TrangThai <> N'DaDat' THROW 51019, N'Chi lich dang dat moi duoc huy va hoan buoi PT.', 1;

        UPDATE dbo.LICH_HEN_PT SET TrangThai = N'DaHuy' WHERE MaLH = @MaLH;
        UPDATE dbo.HOC_VIEN_GOI_TAP
           SET SoBuoiPTConLai = SoBuoiPTConLai + 1
         WHERE MaHVGoi = @MaHVGoi;
        COMMIT TRANSACTION;
        SELECT @MaLH AS MaLH, N'Huy lich thanh cong; da hoan buoi PT' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_DieuChuyenNhanVien
    @MaNV INT,
    @MaCN_Moi INT,
    @NgayChuyen DATE,
    @ChucVuMoi NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @NgayBatDauCu DATE, @MaCNCu INT, @ChucVuCu NVARCHAR(50), @TrangThai NVARCHAR(30);
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @MaNV = MaNV, @TrangThai = TrangThai
        FROM dbo.NHAN_VIEN WITH (UPDLOCK, HOLDLOCK)
        WHERE MaNV = @MaNV;
        IF @TrangThai IS NULL THROW 51020, N'Nhan vien khong ton tai.', 1;
        IF @TrangThai <> N'Dang lam' THROW 51021, N'Khong the dieu chuyen nhan vien da nghi viec.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN = @MaCN_Moi)
            THROW 51022, N'Chi nhanh moi khong ton tai.', 1;

        SELECT TOP (1) @NgayBatDauCu = NgayBatDau, @MaCNCu = MaCN, @ChucVuCu = ChucVu
        FROM dbo.LICH_SU_CONG_TAC WITH (UPDLOCK, HOLDLOCK)
        WHERE MaNV = @MaNV AND NgayKetThuc IS NULL
        ORDER BY NgayBatDau DESC;
        IF @NgayBatDauCu IS NULL THROW 51023, N'Khong tim thay giai doan cong tac dang mo.', 1;
        IF @NgayChuyen <= @NgayBatDauCu THROW 51024, N'Ngay chuyen phai sau ngay bat dau giai doan hien tai.', 1;
        IF @MaCNCu = @MaCN_Moi AND ISNULL(@ChucVuCu,N'') = ISNULL(@ChucVuMoi,@ChucVuCu)
            THROW 51025, N'Chi nhanh va chuc vu khong thay doi.', 1;

        UPDATE dbo.LICH_SU_CONG_TAC
        SET NgayKetThuc = DATEADD(DAY, -1, @NgayChuyen)
        WHERE MaNV = @MaNV AND NgayBatDau = @NgayBatDauCu;
        INSERT dbo.LICH_SU_CONG_TAC(MaNV, NgayBatDau, MaCN, ChucVu, NgayKetThuc)
        VALUES (@MaNV, @NgayChuyen, @MaCN_Moi, COALESCE(@ChucVuMoi,@ChucVuCu), NULL);
        UPDATE dbo.NHAN_VIEN
        SET MaCN = @MaCN_Moi, ChucVu = COALESCE(@ChucVuMoi, ChucVu)
        WHERE MaNV = @MaNV;
        COMMIT TRANSACTION;
        SELECT N'Dieu chuyen thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_ThemNhanVien
    @MaCN INT,
    @HoTen NVARCHAR(100),
    @SDT VARCHAR(15) = NULL,
    @ChucVu NVARCHAR(50),
    @NgayVaoLam DATE,
    @LuongCoBan DECIMAL(18,2)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @MaNV INT;
    IF @LuongCoBan < 0 THROW 51100, N'Luong co ban khong duoc am.', 1;
    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN=@MaCN)
            THROW 51101, N'Chi nhanh khong ton tai.', 1;
        INSERT dbo.NHAN_VIEN(MaCN,HoTen,SDT,ChucVu,NgayVaoLam,TrangThai,LuongCoBan)
        VALUES(@MaCN,@HoTen,@SDT,@ChucVu,@NgayVaoLam,N'Dang lam',@LuongCoBan);
        SET @MaNV=CONVERT(INT,SCOPE_IDENTITY());
        INSERT dbo.LICH_SU_CONG_TAC(MaNV,NgayBatDau,MaCN,ChucVu,NgayKetThuc)
        VALUES(@MaNV,@NgayVaoLam,@MaCN,@ChucVu,NULL);
        INSERT dbo.LICH_SU_LUONG(MaNV,NgayHieuLuc,MucLuong,NgayHetHieuLuc)
        VALUES(@MaNV,@NgayVaoLam,@LuongCoBan,NULL);
        COMMIT TRANSACTION;
        SELECT @MaNV AS MaNV,N'Tao nhan vien thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_NghiViec
    @MaNV INT,
    @NgayNghi DATE
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @NgayCT DATE,@NgayLuong DATE;
    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WITH (UPDLOCK,HOLDLOCK) WHERE MaNV=@MaNV AND TrangThai=N'Dang lam')
            THROW 51110, N'Nhan vien khong ton tai hoac da nghi viec.', 1;
        SELECT TOP(1) @NgayCT=NgayBatDau FROM dbo.LICH_SU_CONG_TAC WITH (UPDLOCK,HOLDLOCK)
        WHERE MaNV=@MaNV AND NgayKetThuc IS NULL ORDER BY NgayBatDau DESC;
        SELECT TOP(1) @NgayLuong=NgayHieuLuc FROM dbo.LICH_SU_LUONG WITH (UPDLOCK,HOLDLOCK)
        WHERE MaNV=@MaNV AND NgayHetHieuLuc IS NULL ORDER BY NgayHieuLuc DESC;
        IF @NgayCT IS NULL OR @NgayLuong IS NULL THROW 51111, N'Thieu giai doan cong tac hoac luong dang mo.', 1;
        IF @NgayNghi < @NgayCT OR @NgayNghi < @NgayLuong
            THROW 51112, N'Ngay nghi viec khong hop le.', 1;
        UPDATE dbo.LICH_SU_CONG_TAC SET NgayKetThuc=@NgayNghi
        WHERE MaNV=@MaNV AND NgayBatDau=@NgayCT;
        UPDATE dbo.LICH_SU_LUONG SET NgayHetHieuLuc=@NgayNghi
        WHERE MaNV=@MaNV AND NgayHieuLuc=@NgayLuong;
        UPDATE dbo.NHAN_VIEN SET TrangThai=N'Da nghi viec' WHERE MaNV=@MaNV;
        COMMIT TRANSACTION;
        SELECT @MaNV AS MaNV,N'Nghi viec thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_CapNhatLuong
    @MaNV INT,
    @MucLuongMoi DECIMAL(18,2),
    @NgayHieuLuc DATE
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @NgayHieuLucCu DATE;
    IF @MucLuongMoi <= 0 THROW 51030, N'Muc luong moi phai lon hon 0.', 1;
    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WITH (UPDLOCK, HOLDLOCK) WHERE MaNV = @MaNV)
            THROW 51031, N'Nhan vien khong ton tai.', 1;
        SELECT TOP (1) @NgayHieuLucCu = NgayHieuLuc
        FROM dbo.LICH_SU_LUONG WITH (UPDLOCK, HOLDLOCK)
        WHERE MaNV = @MaNV AND NgayHetHieuLuc IS NULL
        ORDER BY NgayHieuLuc DESC;
        IF @NgayHieuLucCu IS NULL THROW 51032, N'Khong co dong luong dang hieu luc.', 1;
        IF @NgayHieuLuc <= @NgayHieuLucCu THROW 51033, N'Ngay hieu luc moi phai sau ngay hieu luc hien tai.', 1;

        UPDATE dbo.LICH_SU_LUONG
        SET NgayHetHieuLuc = DATEADD(DAY, -1, @NgayHieuLuc)
        WHERE MaNV = @MaNV AND NgayHieuLuc = @NgayHieuLucCu;
        INSERT dbo.LICH_SU_LUONG(MaNV, NgayHieuLuc, MucLuong, NgayHetHieuLuc)
        VALUES (@MaNV, @NgayHieuLuc, @MucLuongMoi, NULL);
        UPDATE dbo.NHAN_VIEN SET LuongCoBan = @MucLuongMoi WHERE MaNV = @MaNV;
        COMMIT TRANSACTION;
        SELECT N'Cap nhat luong thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_TinhLuongThang
    @Thang TINYINT,
    @Nam SMALLINT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @Thang NOT BETWEEN 1 AND 12 THROW 51040, N'Thang khong hop le.', 1;
    DECLARE @DauThang DATE = DATEFROMPARTS(@Nam,@Thang,1),
            @CuoiThang DATE = EOMONTH(DATEFROMPARTS(@Nam,@Thang,1));

    -- Ghi nhan buoi hoan thanh theo chi nhanh cong tac tai ngay tap va chinh sach tai ngay tap.
    IF EXISTS
    (
        SELECT 1
        FROM dbo.LICH_HEN_PT lh
        OUTER APPLY dbo.fn_ChiNhanhTaiThoiDiem(lh.MaPT, lh.NgayGio) cn
        OUTER APPLY dbo.fn_MucHoaHongTaiThoiDiem(lh.NgayGio) hh
        WHERE lh.NgayGio >= @DauThang AND lh.NgayGio < DATEADD(DAY,1,@CuoiThang)
          AND lh.TrangThai = N'DaHoanThanh'
          AND (cn.MaCN IS NULL OR hh.MaChinhSach IS NULL)
    ) THROW 51041, N'Thieu lich su cong tac hoac chinh sach hoa hong cho buoi PT trong ky.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;
        IF OBJECT_ID('tempdb..#HH_Thang') IS NOT NULL DROP TABLE #HH_Thang;
        SELECT lh.MaPT AS MaNV, @Thang AS Thang, @Nam AS Nam,
               cn.MaCN, hh.MaChinhSach,
               COUNT_BIG(*) AS SoBuoi,
               hh.MucHoaHongBuoi AS DonGia,
               CONVERT(DECIMAL(18,2), COUNT_BIG(*) * hh.MucHoaHongBuoi) AS ThanhTien
        INTO #HH_Thang
        FROM dbo.LICH_HEN_PT lh
        CROSS APPLY dbo.fn_ChiNhanhTaiThoiDiem(lh.MaPT, lh.NgayGio) cn
        CROSS APPLY dbo.fn_MucHoaHongTaiThoiDiem(lh.NgayGio) hh
        WHERE lh.NgayGio >= @DauThang
          AND lh.NgayGio < DATEADD(DAY,1,@CuoiThang)
          AND lh.TrangThai = N'DaHoanThanh'
        GROUP BY lh.MaPT, cn.MaCN, hh.MaChinhSach, hh.MucHoaHongBuoi;

        -- Chay lai cung ky: xoa chi tiet truoc de khong vi pham FK, sau do tinh lai.
        DELETE FROM dbo.CHI_TIET_HOA_HONG WHERE Thang = @Thang AND Nam = @Nam;
        DELETE FROM dbo.BANG_LUONG_THANG WHERE Thang = @Thang AND Nam = @Nam;

        INSERT dbo.BANG_LUONG_THANG(MaNV, Thang, Nam, LuongCoBan, TongHoaHong, TongThucLanh)
        SELECT nv.MaNV, @Thang, @Nam, ls.MucLuong, 0, ls.MucLuong
        FROM dbo.NHAN_VIEN nv
        CROSS APPLY dbo.fn_LuongTaiNgay(nv.MaNV, @CuoiThang) ls
        WHERE EXISTS
        (
            SELECT 1 FROM dbo.LICH_SU_CONG_TAC ct
            WHERE ct.MaNV = nv.MaNV
              AND ct.NgayBatDau <= @CuoiThang
              AND (ct.NgayKetThuc IS NULL OR ct.NgayKetThuc >= @DauThang)
        );

        INSERT dbo.CHI_TIET_HOA_HONG(MaNV, Thang, Nam, MaCN, MaChinhSach, SoBuoi, DonGia, ThanhTien)
        SELECT MaNV, Thang, Nam, MaCN, MaChinhSach, CONVERT(INT,SoBuoi), DonGia, ThanhTien
        FROM #HH_Thang;

        UPDATE bl
           SET TongHoaHong = ISNULL(x.TongHoaHong,0),
               TongThucLanh = bl.LuongCoBan + ISNULL(x.TongHoaHong,0)
        FROM dbo.BANG_LUONG_THANG bl
        OUTER APPLY
        (
            SELECT SUM(ct.ThanhTien) AS TongHoaHong
            FROM dbo.CHI_TIET_HOA_HONG ct
            WHERE ct.MaNV = bl.MaNV AND ct.Thang = bl.Thang AND ct.Nam = bl.Nam
        ) x
        WHERE bl.Thang = @Thang AND bl.Nam = @Nam;
        COMMIT TRANSACTION;
        SELECT @Thang AS Thang, @Nam AS Nam,
               (SELECT COUNT(*) FROM dbo.BANG_LUONG_THANG WHERE Thang=@Thang AND Nam=@Nam) AS SoBangLuong,
               (SELECT COUNT(*) FROM dbo.CHI_TIET_HOA_HONG WHERE Thang=@Thang AND Nam=@Nam) AS SoDongHoaHong,
               (SELECT ISNULL(SUM(SoBuoi),0) FROM dbo.CHI_TIET_HOA_HONG WHERE Thang=@Thang AND Nam=@Nam) AS TongBuoiPT;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_ThanhToanGoiTap
    @MaHV INT,
    @MaNV INT,
    @MaCN INT,
    @MaGoi INT,
    @HinhThucThanhToan NVARCHAR(40) = N'Tien mat'
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @Gia DECIMAL(18,2), @ThoiHan INT, @SoBuoi INT,
            @Now DATETIME2(0) = SYSDATETIME(), @Ngay DATE, @MaHVGoi INT,
            @MaHD INT, @Tong DECIMAL(18,2), @Diem INT;
    SET @Ngay = CONVERT(date, @Now);
    BEGIN TRY
        BEGIN TRANSACTION;
        -- Serializa thanh toan cua cung hoi vien, tranh mat cap nhat chi tieu.
        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WITH (UPDLOCK, HOLDLOCK) WHERE MaHV=@MaHV)
            THROW 51051, N'Hoi vien khong ton tai.', 1;
        SELECT @Gia = GiaTien, @ThoiHan = ThoiHanThang, @SoBuoi = SoBuoiPT
        FROM dbo.GOI_DICH_VU WITH (UPDLOCK, HOLDLOCK)
        WHERE MaGoi = @MaGoi AND TrangThai = N'Dang kinh doanh';
        IF @Gia IS NULL THROW 51050, N'Goi dich vu khong ton tai hoac ngung kinh doanh.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WHERE MaNV=@MaNV)
            THROW 51052, N'Nhiem vu thanh toan khong co nhan vien hop le.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN=@MaCN)
            THROW 51053, N'Chi nhanh khong ton tai.', 1;
        IF @HinhThucThanhToan NOT IN (N'Tien mat',N'VNPay',N'The')
            THROW 51054, N'Hinh thuc thanh toan khong hop le.', 1;

        SET @Tong = @Gia;
        SET @Diem = CONVERT(INT, FLOOR(@Tong / 100000.0)); -- 1 diem / 100.000 VND
        INSERT dbo.HOC_VIEN_GOI_TAP(MaHV, MaGoi, NgayBatDau, NgayHetHan, SoBuoiPTConLai, TrangThai)
        VALUES (@MaHV, @MaGoi, @Ngay, DATEADD(DAY,-1,DATEADD(MONTH,@ThoiHan,@Ngay)), @SoBuoi, N'ConHieuLuc');
        SET @MaHVGoi = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.HOA_DON(NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan)
        VALUES (@Now, 0, @MaHV, @MaNV, @MaCN, @HinhThucThanhToan);
        SET @MaHD = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.CHI_TIET_HOA_DON(MaHD, MaGoi, MaSP, MaHVGoi, SoLuong, DonGia, GiamGia, TongTien)
        VALUES (@MaHD, @MaGoi, NULL, @MaHVGoi, 1, @Gia, 0, @Tong);

        UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK, SERIALIZABLE)
           SET SoHoaDon = SoHoaDon + 1,
               DoanhThu = DoanhThu + @Tong
         WHERE Ngay = @Ngay AND MaCN = @MaCN;
        IF @@ROWCOUNT = 0
            INSERT dbo.TH_DOANH_THU_NGAY(Ngay, MaCN, SoHoaDon, DoanhThu)
            VALUES (@Ngay, @MaCN, 1, @Tong);

        -- Trigger tren LICH_SU_DIEM tu cong DiemLoyalty; UNIQUE(MaHD) chan cong lap.
        INSERT dbo.LICH_SU_DIEM(ThoiDiem, DiemCong, MaHD, MaHV)
        VALUES (@Now, @Diem, @MaHD, @MaHV);

        UPDATE hv
           SET TongChiTieu12Thang = hv.TongChiTieu12Thang + @Tong,
               MaHang = h.MaHang
        FROM dbo.HOI_VIEN hv
        CROSS APPLY
        (
            SELECT TOP (1) MaHang
            FROM dbo.HANG_HOI_VIEN
            WHERE NguongChiTieuToiThieu <= hv.TongChiTieu12Thang + @Tong
            ORDER BY NguongChiTieuToiThieu DESC
        ) h
        WHERE hv.MaHV = @MaHV;

        COMMIT TRANSACTION;
        SELECT @MaHD AS MaHD, @MaHVGoi AS MaHVGoi, @Tong AS TongTien, @Diem AS DiemCong, N'Thanh toan thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_ThanhToanSanPham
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
    DECLARE @Gia DECIMAL(18,2), @Tong DECIMAL(18,2), @MaHD INT,
            @Diem INT, @Now DATETIME2(0) = SYSDATETIME(), @Ngay DATE;
    SET @Ngay = CONVERT(date,@Now);
    IF @SoLuong <= 0 THROW 51070, N'So luong mua phai lon hon 0.', 1;
    SET @GiamGia = ISNULL(@GiamGia,0);
    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WITH (UPDLOCK,HOLDLOCK) WHERE MaHV=@MaHV)
            THROW 51071, N'Hoi vien khong ton tai.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WHERE MaNV=@MaNV)
            THROW 51072, N'Nhan vien khong ton tai.', 1;
        SELECT @Gia = GiaBan FROM dbo.SAN_PHAM WHERE MaSP=@MaSP;
        IF @Gia IS NULL THROW 51073, N'San pham khong ton tai.', 1;
        IF @HinhThucThanhToan NOT IN (N'Tien mat',N'VNPay',N'The')
            THROW 51074, N'Hinh thuc thanh toan khong hop le.', 1;
        SET @Tong = @Gia * @SoLuong - ISNULL(@GiamGia,0);
        IF @GiamGia < 0 OR @Tong < 0 THROW 51075, N'Giam gia khong hop le.', 1;

        UPDATE dbo.TON_KHO WITH (UPDLOCK,HOLDLOCK)
           SET SoLuongTon = SoLuongTon - @SoLuong
         WHERE MaSP=@MaSP AND MaCN=@MaCN AND SoLuongTon >= @SoLuong;
        IF @@ROWCOUNT = 0 THROW 51076, N'Khong du ton kho tai chi nhanh.', 1;

        INSERT dbo.HOA_DON(NgayLap,TongTien,MaHV,MaNV,MaCN,HinhThucThanhToan)
        VALUES (@Now,0,@MaHV,@MaNV,@MaCN,@HinhThucThanhToan);
        SET @MaHD = CONVERT(INT,SCOPE_IDENTITY());
        INSERT dbo.CHI_TIET_HOA_DON(MaHD,MaGoi,MaSP,MaHVGoi,SoLuong,DonGia,GiamGia,TongTien)
        VALUES (@MaHD,NULL,@MaSP,NULL,@SoLuong,@Gia,@GiamGia,@Tong);

        UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK,SERIALIZABLE)
           SET SoHoaDon=SoHoaDon+1, DoanhThu=DoanhThu+@Tong
         WHERE Ngay=@Ngay AND MaCN=@MaCN;
        IF @@ROWCOUNT=0
            INSERT dbo.TH_DOANH_THU_NGAY(Ngay,MaCN,SoHoaDon,DoanhThu) VALUES(@Ngay,@MaCN,1,@Tong);

        SET @Diem = CONVERT(INT,FLOOR(@Tong/100000.0));
        INSERT dbo.LICH_SU_DIEM(ThoiDiem,DiemCong,MaHD,MaHV)
        VALUES(@Now,@Diem,@MaHD,@MaHV);
        UPDATE hv
           SET TongChiTieu12Thang=hv.TongChiTieu12Thang+@Tong,
               MaHang=h.MaHang
        FROM dbo.HOI_VIEN hv
        CROSS APPLY
        (
            SELECT TOP(1) MaHang FROM dbo.HANG_HOI_VIEN
            WHERE NguongChiTieuToiThieu <= hv.TongChiTieu12Thang+@Tong
            ORDER BY NguongChiTieuToiThieu DESC
        ) h
        WHERE hv.MaHV=@MaHV;

        COMMIT TRANSACTION;
        SELECT @MaHD AS MaHD,@Tong AS TongTien,@Diem AS DiemCong,N'Thanh toan san pham thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_DoiSoatDem
    @NgayChot DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @NgayChot IS NULL SET @NgayChot = CONVERT(date,GETDATE());
    DECLARE @TuNgay DATE = DATEADD(MONTH,-12,@NgayChot), @SoHoiVienDieuChinh INT;
    BEGIN TRY
        BEGIN TRANSACTION;
        -- Giu khoa cac dong hoi vien trong luc doi soat de khong chen voi giao dich thanh toan.
        SELECT MaHV INTO #KhoaHoiVien FROM dbo.HOI_VIEN WITH (UPDLOCK,HOLDLOCK);
        ;WITH CT AS
        (
            SELECT MaHV,SUM(TongTien) AS TongChiTieu
            FROM dbo.HOA_DON
            WHERE NgayLap >= @TuNgay AND NgayLap < DATEADD(DAY,1,@NgayChot)
            GROUP BY MaHV
        ), DT AS
        (
            SELECT MaHV,SUM(DiemCong) AS TongDiem
            FROM dbo.LICH_SU_DIEM
            GROUP BY MaHV
        )
        SELECT hv.MaHV,
               CONVERT(DECIMAL(18,2),ISNULL(ct.TongChiTieu,0)) AS TongChiTieu12Thang,
               CONVERT(INT,ISNULL(dt.TongDiem,0)) AS DiemLoyalty,
               hang.MaHang
        INTO #DoiSoat
        FROM dbo.HOI_VIEN hv
        LEFT JOIN CT ct ON ct.MaHV=hv.MaHV
        LEFT JOIN DT dt ON dt.MaHV=hv.MaHV
        CROSS APPLY
        (
            SELECT TOP(1) MaHang
            FROM dbo.HANG_HOI_VIEN
            WHERE NguongChiTieuToiThieu <= ISNULL(ct.TongChiTieu,0)
            ORDER BY NguongChiTieuToiThieu DESC
        ) hang;

        UPDATE hv
           SET TongChiTieu12Thang = ds.TongChiTieu12Thang,
               DiemLoyalty = ds.DiemLoyalty,
               MaHang = ds.MaHang
        OUTPUT inserted.MaHV, SYSDATETIME(),
               deleted.TongChiTieu12Thang, inserted.TongChiTieu12Thang,
               deleted.DiemLoyalty, inserted.DiemLoyalty,
               deleted.MaHang, inserted.MaHang
        INTO dbo.NHAT_KY_DOI_SOAT
            (MaHV,ThoiDiem,ChiTieuCu,ChiTieuMoi,DiemCu,DiemMoi,MaHangCu,MaHangMoi)
        FROM dbo.HOI_VIEN hv
        JOIN #DoiSoat ds ON ds.MaHV=hv.MaHV
        WHERE hv.TongChiTieu12Thang <> ds.TongChiTieu12Thang
           OR hv.DiemLoyalty <> ds.DiemLoyalty
           OR hv.MaHang <> ds.MaHang;
        SET @SoHoiVienDieuChinh = @@ROWCOUNT;
        COMMIT TRANSACTION;
        SELECT @NgayChot AS NgayChot,@SoHoiVienDieuChinh AS SoHoiVienDuocDoiSoat;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE PROCEDURE dbo.sp_DieuChinhTonKho
    @MaSP INT,
    @MaCN INT,
    @SoLuongThayDoi INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        UPDATE dbo.TON_KHO WITH (UPDLOCK, HOLDLOCK)
           SET SoLuongTon = SoLuongTon + @SoLuongThayDoi
         WHERE MaSP = @MaSP AND MaCN = @MaCN
           AND SoLuongTon + @SoLuongThayDoi >= 0;
        IF @@ROWCOUNT = 0
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM dbo.SAN_PHAM WHERE MaSP=@MaSP)
                THROW 51060, N'San pham khong ton tai.', 1;
            IF NOT EXISTS (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN=@MaCN)
                THROW 51061, N'Chi nhanh khong ton tai.', 1;
            IF @SoLuongThayDoi < 0
                THROW 51062, N'Ton kho khong du de xuat kho.', 1;
            INSERT dbo.TON_KHO(MaSP, MaCN, SoLuongTon) VALUES (@MaSP,@MaCN,@SoLuongThayDoi);
        END;
        COMMIT TRANSACTION;
        SELECT * FROM dbo.TON_KHO WHERE MaSP=@MaSP AND MaCN=@MaCN;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

/* 7. SINH DU LIEU KIEM THU CO TINH LAP LAI (DETERMINISTIC)
   CHECK_IN duoc sinh 300.001 dong/thang trong 08-10/2026 de sat muc tang truong cua de bai. */
IF OBJECT_ID('tempdb..#N') IS NOT NULL DROP TABLE #N;
CREATE TABLE #N(n INT NOT NULL PRIMARY KEY);
;WITH D AS
(
    SELECT n FROM (VALUES(0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) v(n)
), Nums AS
(
    SELECT ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS n
    FROM D a CROSS JOIN D b CROSS JOIN D c CROSS JOIN D d CROSS JOIN D e CROSS JOIN D f
)
INSERT #N(n)
SELECT CONVERT(INT,n) FROM Nums WHERE n <= 1000000;
GO

-- 7.1 Chi nhanh: dung 12 chi nhanh theo mo ta FitLife Hub.
INSERT dbo.CHI_NHANH(TenCN, DiaChi, SDT, GioMoCua, GioDongCua)
VALUES
(N'FitLife Hub - Quan 1',N'Quan 1, TP. Ho Chi Minh','02838200001','05:30','22:00'),
(N'FitLife Hub - Thu Duc',N'Thu Duc, TP. Ho Chi Minh','02838200002','05:30','22:00'),
(N'FitLife Hub - Binh Thanh',N'Binh Thanh, TP. Ho Chi Minh','02838200003','05:30','22:00'),
(N'FitLife Hub - Tan Binh',N'Tan Binh, TP. Ho Chi Minh','02838200004','05:30','22:00'),
(N'FitLife Hub - Da Nang',N'Hai Chau, Da Nang','02363820001','05:30','22:00'),
(N'FitLife Hub - Hai Phong',N'Ngo Quyen, Hai Phong','02253820001','05:30','22:00'),
(N'FitLife Hub - Ha Noi 1',N'Cau Giay, Ha Noi','02438200001','05:30','22:00'),
(N'FitLife Hub - Ha Noi 2',N'Ba Dinh, Ha Noi','02438200002','05:30','22:00'),
(N'FitLife Hub - Can Tho',N'Ninh Kieu, Can Tho','02923820001','05:30','22:00'),
(N'FitLife Hub - Nha Trang',N'Nha Trang, Khanh Hoa','02583820001','05:30','22:00'),
(N'FitLife Hub - Hue',N'TP. Hue','02343820001','05:30','22:00'),
(N'FitLife Hub - Bien Hoa',N'Bien Hoa, Dong Nai','02513820001','05:30','22:00');
GO
-- Nguong 5 trieu/15 trieu la gia dinh mo phong cua nhom (de bai khong quy dinh nguong so).
SET IDENTITY_INSERT dbo.HANG_HOI_VIEN ON;
INSERT dbo.HANG_HOI_VIEN(MaHang,TenHang,NguongChiTieuToiThieu)
VALUES (1,N'Silver',0),(2,N'Gold',5000000),(3,N'Platinum',15000000);
SET IDENTITY_INSERT dbo.HANG_HOI_VIEN OFF;
GO
INSERT dbo.GOI_DICH_VU(TenGoi,LoaiGoi,ThoiHanThang,SoBuoiPT,GiaTien,TrangThai)
VALUES
(N'Gym co ban 1 thang',N'Gym',1,0,500000,N'Dang kinh doanh'),
(N'Gym 3 thang',N'Gym',3,2,1350000,N'Dang kinh doanh'),
(N'Gym 6 thang',N'Gym',6,4,2500000,N'Dang kinh doanh'),
(N'Gym 12 thang',N'Gym',12,8,4600000,N'Dang kinh doanh'),
(N'Yoga 3 thang',N'Yoga',3,0,1600000,N'Dang kinh doanh'),
(N'GroupX 3 thang',N'GroupX',3,0,1450000,N'Dang kinh doanh'),
(N'Gym + PT 10 buoi',N'PT',3,10,3200000,N'Dang kinh doanh'),
(N'Gym + PT 20 buoi',N'PT',6,20,5900000,N'Dang kinh doanh'),
(N'Spa/Sauna 5 lan',N'Spa',2,0,900000,N'Dang kinh doanh'),
(N'Gym Premium 12 thang',N'Premium',12,12,7500000,N'Dang kinh doanh');
GO
INSERT dbo.DICH_VU(TenDV,LoaiDV)
VALUES (N'Gym',N'Tap luyen'),(N'Yoga',N'Tap luyen'),(N'GroupX',N'Tap luyen'),
       (N'Huan luyen vien ca nhan',N'PT'),(N'Spa',N'Thu gian'),(N'Sauna',N'Thu gian'),
       (N'Tu van dinh duong',N'Tu van'),(N'Do InBody',N'Tu van'),
       (N'Locker',N'Tien ich'),(N'Phong thay do',N'Tien ich'),
       (N'Zumba',N'Tap luyen'),(N'Pilates',N'Tap luyen'),
       (N'Boxing',N'Tap luyen'),(N'Cycling',N'Tap luyen'),
       (N'Fitness assessment',N'Tu van'),(N'Massage',N'Thu gian'),
       (N'Ice bath',N'Thu gian'),(N'Khu cardio',N'Tap luyen'),
       (N'Khu ta',N'Tap luyen'),(N'Phong tap rieng',N'Tien ich');
GO
INSERT dbo.CN_DICH_VU(MaCN,MaDV)
SELECT cn.MaCN,dv.MaDV FROM dbo.CHI_NHANH cn CROSS JOIN dbo.DICH_VU dv;
GO
INSERT dbo.SAN_PHAM(MucTonToiThieu,GiaBan,Loai,TenSP)
SELECT 10, 50000 + n*1250,
       CASE WHEN n%3=0 THEN N'Thuc pham bo sung' WHEN n%3=1 THEN N'Phu kien' ELSE N'Do tap' END,
       CONCAT(N'San pham FitLife ',n)
FROM #N WHERE n<=100;
GO
INSERT dbo.TON_KHO(MaSP,MaCN,SoLuongTon)
SELECT sp.MaSP,cn.MaCN,1000 + ((sp.MaSP*7+cn.MaCN*13)%500)
FROM dbo.SAN_PHAM sp CROSS JOIN dbo.CHI_NHANH cn;
GO

-- 7.2 Nhan vien: 10.000 ho so; 6.000 PT, 2.000 le tan, 500 quan ly, con lai ban hang.
INSERT dbo.NHAN_VIEN(MaCN,HoTen,SDT,ChucVu,NgayVaoLam,TrangThai,LuongCoBan)
SELECT TOP (10000) ((n-1)%12)+1,
       CONCAT(N'Nhan vien ',RIGHT('00000'+CONVERT(varchar(5),n),5)),
       CONCAT('09',RIGHT('00000000'+CONVERT(varchar(8),n),8)),
       CASE WHEN n<=6000 THEN N'PT'
            WHEN n<=8000 THEN N'Le tan'
            WHEN n<=8500 THEN N'Quan ly chi nhanh'
            ELSE N'Nhan vien ban hang' END,
       '2024-01-01', N'Dang lam', 9000000 + (n%10)*100000
FROM #N WHERE n<=10000
ORDER BY n;
GO
-- Bulk seed co tinh lap lai: tam tat trigger chong chong lan, sau do bat lai va tu kiem tra.
DISABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
DISABLE TRIGGER dbo.trg_LSL_ChongLan ON dbo.LICH_SU_LUONG;
-- Moi nhan vien co 9 giai doan cong tac lien tuc, giai doan cuoi dang mo (90.000 dong).
INSERT dbo.LICH_SU_CONG_TAC(MaNV,NgayBatDau,MaCN,ChucVu,NgayKetThuc)
SELECT nv.MaNV,
       DATEADD(MONTH,(p.k-1)*4,CONVERT(date,'2024-01-01')),
       ((nv.MaNV + p.k*5 - 1)%12)+1,
       nv.ChucVu,
       CASE WHEN p.k=9 THEN NULL
            ELSE DATEADD(DAY,-1,DATEADD(MONTH,p.k*4,CONVERT(date,'2024-01-01'))) END
FROM dbo.NHAN_VIEN nv
CROSS JOIN (VALUES(1),(2),(3),(4),(5),(6),(7),(8),(9)) p(k);
GO
-- 9 muc luong/nhan vien (90.000 dong), khong chong lan thoi gian.
INSERT dbo.LICH_SU_LUONG(MaNV,NgayHieuLuc,MucLuong,NgayHetHieuLuc)
SELECT nv.MaNV,
       DATEADD(MONTH,(p.k-1)*4,CONVERT(date,'2024-01-01')),
       8500000 + (nv.MaNV%15)*100000 + (p.k-1)*250000,
       CASE WHEN p.k=9 THEN NULL
            ELSE DATEADD(DAY,-1,DATEADD(MONTH,p.k*4,CONVERT(date,'2024-01-01'))) END
FROM dbo.NHAN_VIEN nv
CROSS JOIN (VALUES(1),(2),(3),(4),(5),(6),(7),(8),(9)) p(k);
GO
ENABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
ENABLE TRIGGER dbo.trg_LSL_ChongLan ON dbo.LICH_SU_LUONG;
-- Kiem tra doc lap khong co khoang thoi gian chong lan sau bulk seed.
IF EXISTS
(
    SELECT 1 FROM dbo.LICH_SU_CONG_TAC a
    JOIN dbo.LICH_SU_CONG_TAC b ON b.MaNV=a.MaNV AND a.NgayBatDau<b.NgayBatDau
      AND a.NgayBatDau<=ISNULL(b.NgayKetThuc,CONVERT(date,'99991231'))
      AND b.NgayBatDau<=ISNULL(a.NgayKetThuc,CONVERT(date,'99991231'))
) THROW 51200,N'Du lieu LICH_SU_CONG_TAC bi chong lan.',1;
IF EXISTS
(
    SELECT 1 FROM dbo.LICH_SU_LUONG a
    JOIN dbo.LICH_SU_LUONG b ON b.MaNV=a.MaNV AND a.NgayHieuLuc<b.NgayHieuLuc
      AND a.NgayHieuLuc<=ISNULL(b.NgayHetHieuLuc,CONVERT(date,'99991231'))
      AND b.NgayHieuLuc<=ISNULL(a.NgayHetHieuLuc,CONVERT(date,'99991231'))
) THROW 51201,N'Du lieu LICH_SU_LUONG bi chong lan.',1;
GO
-- Dong bo chi nhanh va chuc vu hien tai tu giai doan cong tac moi nhat.
;WITH MoiNhat AS
(
    SELECT MaNV, MaCN, ChucVu, ROW_NUMBER() OVER (PARTITION BY MaNV ORDER BY NgayBatDau DESC) AS rn
    FROM dbo.LICH_SU_CONG_TAC
)
UPDATE nv SET MaCN = m.MaCN, ChucVu = m.ChucVu
FROM dbo.NHAN_VIEN nv JOIN MoiNhat m ON m.MaNV=nv.MaNV AND m.rn=1;
GO
-- Dong bo cache luong tren NHAN_VIEN theo muc luong hieu luc hien tai.
UPDATE nv SET LuongCoBan = l.MucLuong
FROM dbo.NHAN_VIEN nv
CROSS APPLY dbo.fn_LuongTaiNgay(nv.MaNV,CONVERT(date,'2026-12-26')) l;
GO
INSERT dbo.HOA_HONG_PT(MucHoaHongBuoi,NgayHieuLuc,NgayHetHieuLuc)
VALUES (150000,'2024-01-01','2025-06-30'),
       (180000,'2025-07-01','2026-03-14'),
       (200000,'2026-03-15',NULL);
GO

-- 7.3 Hoi vien: 100.000 ho so; diem va chi tieu duoc tinh tu giao dich, khong gan ngau nhien.
DECLARE @NgayMoPhong DATE = '2026-12-26';
INSERT dbo.HOI_VIEN(HoTen,SDT,Email,CCCD,GioiTinh,NgaySinh,NgayDangKy)
SELECT TOP (100000) CONCAT(N'Hoi vien ',RIGHT('000000'+CONVERT(varchar(6),n),6)),
       CONCAT('08',RIGHT('00000000'+CONVERT(varchar(8),n),8)),
       CONCAT('hv',n,'@fitlife.test'),
       RIGHT(REPLICATE('0',12)+CONVERT(varchar(12),n),12),
       CASE WHEN n%2=0 THEN N'Nam' ELSE N'Nu' END,
       DATEADD(DAY,-(7000+(n%9000)),@NgayMoPhong),
       DATEADD(DAY,-(n%900),@NgayMoPhong)
FROM #N WHERE n<=100000
ORDER BY n;
GO

-- 7.4 80.000 dang ky goi co ban; trang thai va han goi khop voi ThoiHanThang.
DECLARE @NgayMoPhong_Goi DATE = '2026-12-26';
;WITH N AS
(
    SELECT TOP (80000) n FROM #N WHERE n<=80000 ORDER BY n
)
INSERT dbo.HOC_VIEN_GOI_TAP(MaHV,MaGoi,NgayBatDau,NgayHetHan,SoBuoiPTConLai,TrangThai)
SELECT n.n,
       ((n.n-1)%10)+1,
       d.NgayBatDau,
       DATEADD(DAY,-1,DATEADD(MONTH,g.ThoiHanThang,d.NgayBatDau)),
       CASE WHEN n.n%100<3 AND g.SoBuoiPT>0 THEN 0
            WHEN n.n%100<15 AND g.SoBuoiPT>0 THEN g.SoBuoiPT
            ELSE 0 END,
       CASE WHEN n.n%100<3 AND g.SoBuoiPT>0 THEN N'HetBuoi'
            WHEN n.n%100<15 THEN N'ConHieuLuc'
            ELSE N'HetHan' END
FROM N n
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=((n.n-1)%10)+1
CROSS APPLY
(
    SELECT CASE WHEN n.n%100<15
                THEN DATEADD(DAY,-(n.n%10),@NgayMoPhong_Goi)
                ELSE DATEADD(MONTH,-(g.ThoiHanThang+1+(n.n%24)),@NgayMoPhong_Goi)
           END AS NgayBatDau
) d;
GO

-- Them 120.000 goi PT theo 4 ky 6 thang (30.000 hoi vien x 4 ky).
-- Moi goi co 20 buoi; 3 lich/ky duoc tao ben duoi, phan con lai duoc giu.
IF OBJECT_ID('tempdb..#PTMap') IS NOT NULL DROP TABLE #PTMap;
CREATE TABLE #PTMap
(
    MaHVGoi INT NOT NULL PRIMARY KEY,
    MaHV INT NOT NULL,
    NgayBatDau DATE NOT NULL
);
;MERGE dbo.HOC_VIEN_GOI_TAP AS target
USING
(
    SELECT n.n AS MaHV, 8 AS MaGoi, p.NgayBatDau,
           DATEADD(DAY,-1,DATEADD(MONTH,6,p.NgayBatDau)) AS NgayHetHan
    FROM #N n
    CROSS JOIN (VALUES
        (CONVERT(date,'2025-01-01')),
        (CONVERT(date,'2025-07-01')),
        (CONVERT(date,'2026-01-01')),
        (CONVERT(date,'2026-07-01'))
    ) p(NgayBatDau)
    WHERE n.n<=30000
) AS src
ON 1=0
WHEN NOT MATCHED THEN
    INSERT(MaHV,MaGoi,NgayBatDau,NgayHetHan,SoBuoiPTConLai,TrangThai)
    VALUES(src.MaHV,src.MaGoi,src.NgayBatDau,src.NgayHetHan,20,
           CASE WHEN src.NgayHetHan >= CONVERT(date,'2026-12-26') THEN N'ConHieuLuc' ELSE N'HetHan' END)
OUTPUT inserted.MaHVGoi, src.MaHV, src.NgayBatDau INTO #PTMap(MaHVGoi,MaHV,NgayBatDau);
GO

-- 7.5 120 thiet bi: 10 thiet bi/chi nhanh.
SET IDENTITY_INSERT dbo.THIET_BI ON;
INSERT dbo.THIET_BI(MaTB,MaCN,TenTB,LoaiTB)
SELECT n,((n-1)%12)+1,CONCAT(N'Thiet bi check-in ',n),
       CASE WHEN n%3=0 THEN N'QR Scanner' WHEN n%3=1 THEN N'RFID' ELSE N'Kiosk' END
FROM #N WHERE n<=120;
SET IDENTITY_INSERT dbo.THIET_BI OFF;
GO

-- Bulk seed lich PT theo cac slot da sap lich, khong can trigger row-by-row trong luc nap.
DISABLE TRIGGER dbo.trg_LICH_HEN_PT_Insert_Validate ON dbo.LICH_HEN_PT;
-- 7.6 360.000 lich PT: moi goi PT phat sinh 3 lich trong han goi; moi PT khong bi trung gio.
INSERT dbo.LICH_HEN_PT(MaPT,MaHV,MaCN,NgayGio,GioBatDau,GioKetThuc,MaHVGoi,TrangThai)
SELECT pt.MaPT,
       m.MaHV,
       cn.MaCN,
       dt.NgayTap,
       TIMEFROMPARTS(6+pt.Slot*2,0,0,0,0),
       TIMEFROMPARTS(7+pt.Slot*2,0,0,0,0),
       m.MaHVGoi,
       CASE WHEN (m.MaHV*7 + DATEDIFF(MONTH,CONVERT(date,'2025-01-01'),m.NgayBatDau)*13 + ses.SessionNo*17)%100 < 15
            THEN N'DaHuy' ELSE N'DaHoanThanh' END
FROM #PTMap m
CROSS JOIN (VALUES(1),(2),(3)) ses(SessionNo)
CROSS APPLY (SELECT DATEADD(DAY,7+(ses.SessionNo-1)*60,m.NgayBatDau) AS NgayTap) dt
CROSS APPLY (SELECT ((m.MaHV-1)%6000)+1 AS MaPT, ((m.MaHV-1)/6000) AS Slot) pt
CROSS APPLY dbo.fn_ChiNhanhTaiThoiDiem(pt.MaPT,dt.NgayTap) cn;
GO
-- So buoi con lai = 20 tru so buoi da hoan thanh; lich huy da duoc hoan buoi.
;WITH DaHoanThanh AS
(
    SELECT MaHVGoi,COUNT(*) AS SoBuoiDaDung
    FROM dbo.LICH_HEN_PT
    WHERE TrangThai=N'DaHoanThanh'
    GROUP BY MaHVGoi
)
UPDATE hvgt
SET SoBuoiPTConLai = g.SoBuoiPT - ISNULL(d.SoBuoiDaDung,0)
FROM dbo.HOC_VIEN_GOI_TAP hvgt
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=hvgt.MaGoi
LEFT JOIN DaHoanThanh d ON d.MaHVGoi=hvgt.MaHVGoi
WHERE hvgt.MaHVGoi IN (SELECT MaHVGoi FROM #PTMap);
GO
ENABLE TRIGGER dbo.trg_LICH_HEN_PT_Insert_Validate ON dbo.LICH_HEN_PT;
-- Kiem tra doc lap: moi lich gan dung goi PT, hoi vien, chi nhanh cong tac va khong chong gio.
IF EXISTS
(
    SELECT 1
    FROM dbo.LICH_HEN_PT lh
    JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi=lh.MaHVGoi
    JOIN dbo.GOI_DICH_VU g ON g.MaGoi=hvgt.MaGoi
    OUTER APPLY dbo.fn_ChiNhanhTaiThoiDiem(lh.MaPT,lh.NgayGio) cn
    WHERE hvgt.MaHV<>lh.MaHV OR g.SoBuoiPT<=0
       OR lh.NgayGio<hvgt.NgayBatDau OR lh.NgayGio>hvgt.NgayHetHan
       OR cn.MaCN IS NULL OR cn.MaCN<>lh.MaCN OR ISNULL(cn.ChucVu,N'') NOT LIKE N'PT%'
) THROW 51202,N'Du lieu LICH_HEN_PT khong hop le.',1;
IF EXISTS
(
    SELECT 1
    FROM dbo.LICH_HEN_PT a
    JOIN dbo.LICH_HEN_PT b
      ON b.MaPT=a.MaPT AND b.NgayGio=a.NgayGio AND a.MaLH<b.MaLH
     AND a.TrangThai IN (N'DaDat',N'DaHoanThanh')
     AND b.TrangThai IN (N'DaDat',N'DaHoanThanh')
     AND a.GioBatDau<b.GioKetThuc AND a.GioKetThuc>b.GioBatDau
) THROW 51203,N'Du lieu LICH_HEN_PT co lich PT chong gio.',1;
GO

-- 7.7 80.000 hoa don goi tap; map MaHVGoi -> MaHD bang MERGE OUTPUT, khong gia dinh hai IDENTITY bang nhau.
IF OBJECT_ID('tempdb..#HDMap') IS NOT NULL DROP TABLE #HDMap;
CREATE TABLE #HDMap(MaHVGoi INT NOT NULL PRIMARY KEY, MaHD INT NOT NULL UNIQUE);
;MERGE dbo.HOA_DON AS target
USING
(
    SELECT hvgt.MaHVGoi,hvgt.MaHV,hvgt.MaGoi,
           DATEADD(MINUTE,hvgt.MaHVGoi%1440,
                   DATEADD(DAY,(hvgt.MaHVGoi-1)%725,CONVERT(datetime2(0),'2025-01-01'))) AS NgayLap,
           6000+((hvgt.MaHVGoi-1)%12)+1 AS MaNV, -- le tan duoc phan cong tai cung chi nhanh
           ((hvgt.MaHVGoi-1)%12)+1 AS MaCN,
           CASE WHEN hvgt.MaHVGoi%3=0 THEN N'Tien mat'
                WHEN hvgt.MaHVGoi%3=1 THEN N'VNPay' ELSE N'The' END AS HinhThucThanhToan
    FROM dbo.HOC_VIEN_GOI_TAP hvgt
    WHERE hvgt.MaHVGoi<=80000
) AS src
ON 1=0
WHEN NOT MATCHED THEN
    INSERT(NgayLap,TongTien,MaHV,MaNV,MaCN,HinhThucThanhToan)
    VALUES(src.NgayLap,0,src.MaHV,src.MaNV,src.MaCN,src.HinhThucThanhToan)
OUTPUT src.MaHVGoi,inserted.MaHD INTO #HDMap(MaHVGoi,MaHD);

-- Moi hoa don co dong goi tap tuong ung.
INSERT dbo.CHI_TIET_HOA_DON(MaHD,MaGoi,MaSP,MaHVGoi,SoLuong,DonGia,GiamGia,TongTien)
SELECT map.MaHD,hvgt.MaGoi,NULL,hvgt.MaHVGoi,1,g.GiaTien,0,g.GiaTien
FROM #HDMap map
JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi=map.MaHVGoi
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=hvgt.MaGoi;

-- 20.000 hoa don trong so tren co them mot dong san pham de mo phong hoa don hon hop.
INSERT dbo.CHI_TIET_HOA_DON(MaHD,MaGoi,MaSP,MaHVGoi,SoLuong,DonGia,GiamGia,TongTien)
SELECT map.MaHD,NULL,sp.MaSP,NULL,1,sp.GiaBan,0,sp.GiaBan
FROM #HDMap map
JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi=map.MaHVGoi
JOIN dbo.SAN_PHAM sp ON sp.MaSP=((hvgt.MaHVGoi-1)%100)+1
WHERE hvgt.MaHVGoi%4=0;

-- Tru ton kho cho cac dong san pham da ban trong du lieu seed.
;WITH DaBan AS
(
    SELECT hd.MaCN,ct.MaSP,SUM(ct.SoLuong) AS SoLuongBan
    FROM dbo.CHI_TIET_HOA_DON ct
    JOIN dbo.HOA_DON hd ON hd.MaHD=ct.MaHD
    WHERE ct.MaSP IS NOT NULL
    GROUP BY hd.MaCN,ct.MaSP
)
UPDATE tk SET SoLuongTon=tk.SoLuongTon-db.SoLuongBan
FROM dbo.TON_KHO tk JOIN DaBan db ON db.MaCN=tk.MaCN AND db.MaSP=tk.MaSP;
GO

-- 7.8 Lich su diem: 1 diem / 100.000 VND; trigger tu dong cong DiemLoyalty.
INSERT dbo.LICH_SU_DIEM(ThoiDiem,DiemCong,MaHD,MaHV)
SELECT hd.NgayLap,CONVERT(INT,FLOOR(hd.TongTien/100000.0)),hd.MaHD,hd.MaHV
FROM dbo.HOA_DON hd;
GO

-- 7.9 Tinh chi tieu rolling 12 thang va hang tu hoa don; khong gan ngau nhien theo vong lap.
EXEC dbo.sp_DoiSoatDem @NgayChot='2026-12-26';
GO

-- 7.10 900.003 CHECK_IN: 300.001 dong moi thang trong 08-10/2026 (>300.000 dong/thang).
INSERT dbo.CHECK_IN(MaHV,MaTB,MaCN,ThoiGianVao,ThoiGianRa)
SELECT ((n.n-1)%100000)+1,
       ((n.n-1)%120)+1,
       (((n.n-1)%120)%12)+1,
       t.ThoiGianVao,
       DATEADD(MINUTE,45,t.ThoiGianVao)
FROM #N n
CROSS APPLY
(
    SELECT DATEADD(MONTH,(n.n-1)/300001,CONVERT(datetime2(0),'2026-08-01')) AS MonthStart
) m
CROSS APPLY
(
    SELECT DATEADD(SECOND,
                   CONVERT(INT, CONVERT(BIGINT,((n.n-1)%300001)) *
                       (DATEDIFF(SECOND,m.MonthStart,DATEADD(MONTH,1,m.MonthStart))-1) / 300000),
                   m.MonthStart) AS ThoiGianVao
) t
WHERE n.n<=900003;
GO

-- 7.11 5 phong/chi nhanh; suc chua duoc dung khi tinh ty le lap day.
INSERT dbo.PHONG_TAP(MaCN,SoPhong,TenPhong,SucChua)
SELECT cn.MaCN,v.SoPhong,
       CONCAT(N'Phong ',v.SoPhong,N' - ',cn.TenCN),
       CASE WHEN v.SoPhong=1 THEN 80 ELSE 40 END
FROM dbo.CHI_NHANH cn
CROSS JOIN (VALUES(1),(2),(3),(4),(5)) v(SoPhong);
GO

-- Gan moi luot check-in vao mot phong de co du lieu dem so nguoi dang tap dong thoi.
INSERT dbo.LUOT_SU_DUNG_PHONG(MaCheckIn,MaPhong,MaHV,ThoiGianVao,ThoiGianRa)
SELECT ci.MaCheckIn,p.MaPhong,ci.MaHV,ci.ThoiGianVao,ci.ThoiGianRa
FROM dbo.CHECK_IN ci
JOIN dbo.PHONG_TAP p ON p.MaCN=ci.MaCN AND p.SoPhong=(ci.MaHV%5)+1;
GO

-- 7.12 Tao du lieu bang tong hop tu hoa don goc (ngay + chi nhanh).
INSERT dbo.TH_DOANH_THU_NGAY(Ngay,MaCN,SoHoaDon,DoanhThu)
SELECT CONVERT(date,NgayLap),MaCN,COUNT(*),SUM(TongTien)
FROM dbo.HOA_DON
GROUP BY CONVERT(date,NgayLap),MaCN;
GO

/* 8. TINH BANG LUONG 24 KY: 240.000 dong bang luong va chi tiet hoa hong. */
DECLARE @Ky DATE = '2025-01-01';
WHILE @Ky <= '2026-12-01'
BEGIN
    EXEC dbo.sp_TinhLuongThang @Thang = MONTH(@Ky), @Nam = YEAR(@Ky);
    SET @Ky = DATEADD(MONTH,1,@Ky);
END;
GO

/* 9. KIEM TRA SO DONG - cac bang nghiep vu lon deu vuot 70.000 dong. */
SELECT N'HOI_VIEN' AS TenBang, COUNT_BIG(*) AS SoDong FROM dbo.HOI_VIEN
UNION ALL SELECT N'HOC_VIEN_GOI_TAP', COUNT_BIG(*) FROM dbo.HOC_VIEN_GOI_TAP
UNION ALL SELECT N'LICH_HEN_PT', COUNT_BIG(*) FROM dbo.LICH_HEN_PT
UNION ALL SELECT N'HOA_DON', COUNT_BIG(*) FROM dbo.HOA_DON
UNION ALL SELECT N'CHI_TIET_HOA_DON', COUNT_BIG(*) FROM dbo.CHI_TIET_HOA_DON
UNION ALL SELECT N'LICH_SU_DIEM', COUNT_BIG(*) FROM dbo.LICH_SU_DIEM
UNION ALL SELECT N'CHECK_IN', COUNT_BIG(*) FROM dbo.CHECK_IN
UNION ALL SELECT N'PHONG_TAP', COUNT_BIG(*) FROM dbo.PHONG_TAP
UNION ALL SELECT N'LUOT_SU_DUNG_PHONG', COUNT_BIG(*) FROM dbo.LUOT_SU_DUNG_PHONG
UNION ALL SELECT N'LICH_SU_LUONG', COUNT_BIG(*) FROM dbo.LICH_SU_LUONG
UNION ALL SELECT N'LICH_SU_CONG_TAC', COUNT_BIG(*) FROM dbo.LICH_SU_CONG_TAC
UNION ALL SELECT N'BANG_LUONG_THANG', COUNT_BIG(*) FROM dbo.BANG_LUONG_THANG
UNION ALL SELECT N'CHI_TIET_HOA_HONG', COUNT_BIG(*) FROM dbo.CHI_TIET_HOA_HONG
ORDER BY TenBang;
GO
-- Kiem chung rieng yeu cau tang truong CHECK_IN: 300.001 dong cho moi thang 08-10/2026.
SELECT CONVERT(char(7), ThoiGianVao, 120) AS Thang, COUNT_BIG(*) AS SoDong
FROM dbo.CHECK_IN
GROUP BY CONVERT(char(7), ThoiGianVao, 120)
ORDER BY Thang;
GO

/* 10. CAC TRUY VAN MAU DUNG DE DO PERFORMANCE (P1, P2, P3, HR) */
-- P1-Q1: tim goi con hieu luc cua mot hoi vien; dieu kien SARGable.
DECLARE @MaHV_Test INT, @HomNay DATE = CONVERT(date,GETDATE());
SELECT TOP (1) @MaHV_Test=MaHV
FROM dbo.HOC_VIEN_GOI_TAP
WHERE TrangThai=N'ConHieuLuc'
  AND NgayBatDau<=@HomNay AND NgayHetHan>=@HomNay
ORDER BY NgayHetHan;
SELECT MaHVGoi,MaGoi,NgayBatDau,NgayHetHan,SoBuoiPTConLai
FROM dbo.HOC_VIEN_GOI_TAP
WHERE MaHV=@MaHV_Test AND TrangThai=N'ConHieuLuc'
  AND NgayBatDau<=@HomNay AND NgayHetHan>=@HomNay;
GO
-- P2-KB7: lich su PT cua hoi vien theo khoang ngay; khong dung YEAR(cot).
SELECT lh.MaLH,lh.NgayGio,lh.GioBatDau,lh.GioKetThuc,lh.TrangThai,
       nv.HoTen AS TenPT,cn.TenCN
FROM dbo.LICH_HEN_PT lh
JOIN dbo.NHAN_VIEN nv ON nv.MaNV=lh.MaPT
JOIN dbo.CHI_NHANH cn ON cn.MaCN=lh.MaCN
WHERE lh.MaHV=125
  AND lh.NgayGio>='2026-01-01' AND lh.NgayGio<'2027-01-01'
ORDER BY lh.NgayGio DESC,lh.GioBatDau DESC;
GO
-- P2-KB8: hoi vien sap het han trong 7 ngay, dung date bounds.
DECLARE @TuNgay DATE=CONVERT(date,GETDATE()), @DenNgay DATE=DATEADD(DAY,7,CONVERT(date,GETDATE()));
SELECT hv.MaHV,hv.HoTen,hv.SDT,hvgt.MaHVGoi,hvgt.NgayHetHan,hvgt.SoBuoiPTConLai
FROM dbo.HOC_VIEN_GOI_TAP hvgt
JOIN dbo.HOI_VIEN hv ON hv.MaHV=hvgt.MaHV
WHERE hvgt.TrangThai=N'ConHieuLuc'
  AND hvgt.NgayHetHan>=@TuNgay AND hvgt.NgayHetHan<=@DenNgay
ORDER BY hvgt.NgayHetHan;
GO
-- P3-Q1: danh sach check-in chi nhanh trong khoang [Tu, Den); filter truc tiep ThoiGianVao.
DECLARE @Tu DATETIME2(0)='2026-10-01T00:00:00', @Den DATETIME2(0)='2026-11-01T00:00:00';
SELECT ci.MaCheckIn,hv.MaHV,hv.HoTen,cn.TenCN,tb.TenTB,ci.ThoiGianVao,ci.ThoiGianRa
FROM dbo.CHECK_IN ci
JOIN dbo.HOI_VIEN hv ON hv.MaHV=ci.MaHV
JOIN dbo.CHI_NHANH cn ON cn.MaCN=ci.MaCN
JOIN dbo.THIET_BI tb ON tb.MaTB=ci.MaTB
WHERE ci.MaCN=1 AND ci.ThoiGianVao>=@Tu AND ci.ThoiGianVao<@Den
ORDER BY ci.ThoiGianVao;
GO
-- P3-Q2: thong ke so luot check-in theo gio/chi nhanh (khong goi la ty le lap day).
DECLARE @NgayThongKe DATE='2026-10-15';
SELECT ci.MaCN,DATEPART(HOUR,ci.ThoiGianVao) AS GioTrongNgay,COUNT_BIG(*) AS SoLuotCheckIn
FROM dbo.CHECK_IN ci
WHERE ci.ThoiGianVao>=@NgayThongKe AND ci.ThoiGianVao<DATEADD(DAY,1,@NgayThongKe)
GROUP BY ci.MaCN,DATEPART(HOUR,ci.ThoiGianVao)
ORDER BY ci.MaCN,GioTrongNgay;
GO
-- P3-Q3: doanh thu theo thang/chi nhanh doc bang tong hop, khong quet HOA_DON moi lan.
DECLARE @ThangBaoCao DATE='2026-10-01';
SELECT MaCN,SUM(SoHoaDon) AS SoHoaDon,SUM(DoanhThu) AS DoanhThu
FROM dbo.TH_DOANH_THU_NGAY
WHERE Ngay>=@ThangBaoCao AND Ngay<DATEADD(MONTH,1,@ThangBaoCao)
GROUP BY MaCN ORDER BY MaCN;
GO
-- P3-Q4: ty le lap day thuc tai mot thoi diem = so nguoi dang o phong / suc chua.
DECLARE @ThoiDiemLapDay DATETIME2(0)='2026-10-15T18:00:00';
SELECT p.MaCN,p.MaPhong,p.TenPhong,p.SucChua,
       COUNT_BIG(l.MaLuot) AS SoNguoiDangTap,
       CONVERT(DECIMAL(6,2),COUNT_BIG(l.MaLuot)*100.0/NULLIF(p.SucChua,0)) AS TyLeLapDayPhanTram
FROM dbo.PHONG_TAP p
LEFT JOIN dbo.LUOT_SU_DUNG_PHONG l
  ON l.MaPhong=p.MaPhong
 AND l.ThoiGianVao<=@ThoiDiemLapDay
 AND (l.ThoiGianRa IS NULL OR l.ThoiGianRa>@ThoiDiemLapDay)
GROUP BY p.MaCN,p.MaPhong,p.TenPhong,p.SucChua
ORDER BY p.MaCN,p.MaPhong;
GO
-- NS1: chi nhanh PT tai ngay day.
SELECT * FROM dbo.fn_ChiNhanhTaiThoiDiem(1,'2026-10-10');
GO
-- NS6: hoa hong theo chi nhanh va ky.
SELECT MaCN,COUNT(DISTINCT MaNV) AS SoPT,SUM(SoBuoi) AS TongBuoi,SUM(ThanhTien) AS TongHoaHong
FROM dbo.CHI_TIET_HOA_HONG
WHERE Nam=2026 AND Thang=10
GROUP BY MaCN ORDER BY MaCN;
GO

/* 11. LENH KIEM THU CAC PROCEDURE (BO COMMENT DE CHAY TUNG CA) */
-- EXEC dbo.sp_CheckIn_HoiVien @MaHV=1, @MaTB=1;
-- Sau khi check-in thanh cong, goi sp_BatDauSuDungPhong voi MaCheckIn vua duoc tra ve va MaPhong cua chi nhanh.
-- EXEC dbo.sp_CheckOut_HoiVien @MaHV=1;
-- EXEC dbo.sp_DatLichHenPT @MaPT=1,@MaHV=7,@MaCN=10,@NgayGio='2026-12-10',@GioBatDau='18:00',@GioKetThuc='19:00',@MaHVGoi=NULL;
-- EXEC dbo.sp_HuyLichHenPT @MaLH=1;
-- EXEC dbo.sp_DieuChuyenNhanVien @MaNV=1,@MaCN_Moi=2,@NgayChuyen='2027-01-01',@ChucVuMoi=N'PT';
-- EXEC dbo.sp_CapNhatLuong @MaNV=1,@MucLuongMoi=15000000,@NgayHieuLuc='2027-01-01';
-- EXEC dbo.sp_ThanhToanGoiTap @MaHV=90001,@MaNV=6001,@MaCN=1,@MaGoi=1,@HinhThucThanhToan=N'VNPay';
-- EXEC dbo.sp_ThanhToanSanPham @MaHV=90001,@MaNV=6001,@MaCN=1,@MaSP=1,@SoLuong=1,@HinhThucThanhToan=N'The';
-- EXEC dbo.sp_DoiSoatDem @NgayChot='2026-12-26';
-- EXEC dbo.sp_TaoPartitionCheckInThangMoi @NgayDauThang='2027-02-01';
-- EXEC dbo.sp_ThemNhanVien @MaCN=1,@HoTen=N'PT moi',@ChucVu=N'PT',@NgayVaoLam='2026-12-26',@LuongCoBan=10000000;
-- EXEC dbo.sp_NghiViec @MaNV=1,@NgayNghi='2027-01-01';
-- EXEC dbo.sp_DieuChinhTonKho @MaSP=1,@MaCN=1,@SoLuongThayDoi=-1;
-- EXEC dbo.sp_TinhLuongThang @Thang=12,@Nam=2026;

/* 12. KIEM TRA KHOA NGOAI MOI CO DU LIEU HOP LE KHONG */
DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS;
GO
-- Kiem tra nghiep vu: 3 hang; diem bang tong ledger; hang khop nguong; goi PT va phong khop.
SELECT COUNT(*) AS SoHangHoiVien FROM dbo.HANG_HOI_VIEN;
SELECT COUNT(*) AS SoHoiVienLechDiem
FROM dbo.HOI_VIEN hv
WHERE hv.DiemLoyalty <> ISNULL((SELECT SUM(ls.DiemCong) FROM dbo.LICH_SU_DIEM ls WHERE ls.MaHV=hv.MaHV),0);
SELECT COUNT(*) AS SoHoiVienLechHang
FROM dbo.HOI_VIEN hv
WHERE hv.MaHang <> (SELECT TOP(1) h.MaHang FROM dbo.HANG_HOI_VIEN h
                    WHERE h.NguongChiTieuToiThieu<=hv.TongChiTieu12Thang
                    ORDER BY h.NguongChiTieuToiThieu DESC);
SELECT COUNT(*) AS SoLichHenSaiGoiPT
FROM dbo.LICH_HEN_PT lh
JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi=lh.MaHVGoi
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=hvgt.MaGoi
WHERE hvgt.MaHV<>lh.MaHV OR g.SoBuoiPT<=0
   OR lh.NgayGio<hvgt.NgayBatDau OR lh.NgayGio>hvgt.NgayHetHan;
SELECT COUNT(*) AS SoLuotSuDungPhongSaiChiNhanh
FROM dbo.LUOT_SU_DUNG_PHONG l
JOIN dbo.CHECK_IN ci ON ci.MaCheckIn=l.MaCheckIn
JOIN dbo.PHONG_TAP p ON p.MaPhong=l.MaPhong
WHERE l.MaHV<>ci.MaHV OR p.MaCN<>ci.MaCN;
GO
-- Dem so partition co du lieu cua CHECK_IN.
SELECT p.partition_number, p.rows
FROM sys.partitions p
WHERE p.object_id=OBJECT_ID(N'dbo.CHECK_IN') AND p.index_id=1
ORDER BY p.partition_number;
GO

PRINT N'Hoan tat tao FitLifeHub. Hay xem ket qua dem dong, cac truy van doi soat va thu chay procedure o muc 11.';
GO
