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
    TongChiTieuNam DECIMAL(18,2) NOT NULL CONSTRAINT DF_HV_ChiTieu DEFAULT (0),
    MaHang INT NULL,
    DiemLoyalty INT NOT NULL CONSTRAINT DF_HV_Diem DEFAULT (0),
    CONSTRAINT FK_HV_HANG FOREIGN KEY (MaHang) REFERENCES dbo.HANG_HOI_VIEN(MaHang),
    CONSTRAINT CK_HV_ChiTieu CHECK (TongChiTieuNam >= 0),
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
    TrangThai NVARCHAR(30) NOT NULL,
    CONSTRAINT FK_LHPT_PT FOREIGN KEY (MaPT) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_LHPT_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_LHPT_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_LHPT_Gio CHECK (GioKetThuc > GioBatDau)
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
    HinhThucThanhToan NVARCHAR(40) NULL,
    CONSTRAINT FK_HD_HV FOREIGN KEY (MaHV) REFERENCES dbo.HOI_VIEN(MaHV),
    CONSTRAINT FK_HD_NV FOREIGN KEY (MaNV) REFERENCES dbo.NHAN_VIEN(MaNV),
    CONSTRAINT FK_HD_CN FOREIGN KEY (MaCN) REFERENCES dbo.CHI_NHANH(MaCN),
    CONSTRAINT CK_HD_TongTien CHECK (TongTien >= 0)
);
GO
CREATE TABLE dbo.CHI_TIET_HOA_DON
(
    MaHD INT NOT NULL,
    MaGoi INT NOT NULL,
    MaHVGoi INT NULL,
    SoLuong INT NOT NULL CONSTRAINT DF_CTHD_SoLuong DEFAULT (1),
    DonGia DECIMAL(18,2) NOT NULL,
    GiamGia DECIMAL(18,2) NOT NULL CONSTRAINT DF_CTHD_GiamGia DEFAULT (0),
    TongTien DECIMAL(18,2) NOT NULL,
    CONSTRAINT PK_CHI_TIET_HOA_DON PRIMARY KEY (MaHD, MaGoi),
    CONSTRAINT FK_CTHD_HD FOREIGN KEY (MaHD) REFERENCES dbo.HOA_DON(MaHD),
    CONSTRAINT FK_CTHD_GOI FOREIGN KEY (MaGoi) REFERENCES dbo.GOI_DICH_VU(MaGoi),
    CONSTRAINT FK_CTHD_HVGOI FOREIGN KEY (MaHVGoi) REFERENCES dbo.HOC_VIEN_GOI_TAP(MaHVGoi),
    CONSTRAINT CK_CTHD_SoLuong CHECK (SoLuong > 0),
    CONSTRAINT CK_CTHD_Tien CHECK (DonGia >= 0 AND GiamGia >= 0 AND TongTien >= 0)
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
    CONSTRAINT CK_HHPT_Muc CHECK (MucHoaHongBuoi >= 0)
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
INCLUDE (MaPT, MaCN, GioKetThuc, TrangThai);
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
    -- Chi nhanh tren lich phai la chi nhanh PT cong tac tai ngay day.
    IF EXISTS
    (
        SELECT 1
        FROM inserted i
        OUTER APPLY dbo.fn_ChiNhanhTaiThoiDiem(i.MaPT, i.NgayGio) cn
        WHERE cn.MaCN IS NULL OR cn.MaCN <> i.MaCN OR cn.ChucVu NOT LIKE N'PT%'
    )
    BEGIN
        RAISERROR(N'Lich hen phai dung chi nhanh ma PT cong tac tai ngay hen.', 16, 1);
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
        JOIN dbo.HOC_VIEN_GOI_TAP hvgt ON hvgt.MaHVGoi=i.MaHVGoi
        WHERE i.MaHVGoi IS NOT NULL
          AND (hvgt.MaGoi<>i.MaGoi OR hvgt.MaHV<>hd.MaHV)
    )
    BEGIN
        RAISERROR(N'Goi trong chi tiet hoa don phai khop voi goi va hoi vien tren hoa don.',16,1);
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
        -- Tuan tu hoa thao tac check-in cua cung mot hoi vien.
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
        SELECT @MaCheckIn AS MaCheckIn, @MaCN AS MaCN, @Now AS ThoiGianVao, N'Check-in thanh cong' AS KetQua;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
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
    @GioKetThuc TIME(0)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @LockResult INT, @Resource NVARCHAR(255), @NewId INT;
    SET @Resource = CONCAT(N'FITLIFE_PT_', @MaPT, N'_', CONVERT(char(8), @NgayGio, 112));
    IF @GioKetThuc <= @GioBatDau THROW 51010, N'Gio ket thuc phai sau gio bat dau.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;
        -- Khoa doc quyen dat lich theo tung PT va ngay: tranh 2 session cung dat.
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
            WHERE MaNV = @MaPT AND ChucVu LIKE N'PT%' AND TrangThai = N'Dang lam'
        ) THROW 51013, N'Nhan vien khong phai PT dang lam.', 1;
        IF NOT EXISTS
        (
            SELECT 1 FROM dbo.fn_ChiNhanhTaiThoiDiem(@MaPT, @NgayGio)
            WHERE MaCN = @MaCN AND ChucVu LIKE N'PT%'
        ) THROW 51014, N'PT khong cong tac tai chi nhanh vao ngay da chon.', 1;
        IF NOT EXISTS
        (
            SELECT 1 FROM dbo.HOC_VIEN_GOI_TAP WITH (UPDLOCK, HOLDLOCK)
            WHERE MaHV = @MaHV AND TrangThai = N'ConHieuLuc'
              AND NgayBatDau <= @NgayGio AND NgayHetHan >= @NgayGio
              AND SoBuoiPTConLai > 0
        ) THROW 51015, N'Hoi vien khong co goi PT con hieu luc/het buoi.', 1;
        UPDATE TOP (1) g
        SET g.SoBuoiPTConLai = g.SoBuoiPTConLai - 1
        FROM dbo.HOC_VIEN_GOI_TAP g WITH (UPDLOCK, HOLDLOCK)
        WHERE g.MaHV = @MaHV AND g.TrangThai = N'ConHieuLuc'
          AND g.NgayBatDau <= @NgayGio AND g.NgayHetHan >= @NgayGio
          AND g.SoBuoiPTConLai > 0;
        IF EXISTS
        (
            SELECT 1 FROM dbo.LICH_HEN_PT WITH (UPDLOCK, HOLDLOCK)
            WHERE MaPT = @MaPT AND TrangThai IN (N'DaDat', N'DaHoanThanh')
              AND NgayGio = @NgayGio
              AND @GioBatDau < GioKetThuc AND @GioKetThuc > GioBatDau
        ) THROW 51016, N'PT da co lich trung khung gio.', 1;

        INSERT dbo.LICH_HEN_PT(MaPT, MaHV, MaCN, NgayGio, GioBatDau, GioKetThuc, TrangThai)
        VALUES (@MaPT, @MaHV, @MaCN, @NgayGio, @GioBatDau, @GioKetThuc, N'DaDat');
        SET @NewId = CONVERT(INT, SCOPE_IDENTITY());
        COMMIT TRANSACTION;
        SELECT @NewId AS MaLH, N'Dat lich thanh cong' AS KetQua;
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
            @Ngay DATE = CONVERT(date, SYSDATETIME()), @MaHVGoi INT,
            @MaHD INT, @Tong DECIMAL(18,2), @Diem INT;
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @Gia = GiaTien, @ThoiHan = ThoiHanThang, @SoBuoi = SoBuoiPT
        FROM dbo.GOI_DICH_VU WITH (UPDLOCK, HOLDLOCK)
        WHERE MaGoi = @MaGoi AND TrangThai = N'Dang kinh doanh';
        IF @Gia IS NULL THROW 51050, N'Goi dich vu khong ton tai hoac ngung kinh doanh.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE MaHV=@MaHV)
            THROW 51051, N'Hoi vien khong ton tai.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WHERE MaNV=@MaNV)
            THROW 51052, N'Nhiem vu thanh toan khong co nhan vien hop le.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.CHI_NHANH WHERE MaCN=@MaCN)
            THROW 51053, N'Chi nhanh khong ton tai.', 1;

        SET @Tong = @Gia;
        SET @Diem = CONVERT(INT, FLOOR(@Tong / 10000.0));
        INSERT dbo.HOC_VIEN_GOI_TAP(MaHV, MaGoi, NgayBatDau, NgayHetHan, SoBuoiPTConLai, TrangThai)
        VALUES (@MaHV, @MaGoi, @Ngay, DATEADD(MONTH,@ThoiHan,@Ngay), @SoBuoi, N'ConHieuLuc');
        SET @MaHVGoi = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.HOA_DON(NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan)
        VALUES (SYSDATETIME(), 0, @MaHV, @MaNV, @MaCN, @HinhThucThanhToan);
        SET @MaHD = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.CHI_TIET_HOA_DON(MaHD, MaGoi, MaHVGoi, SoLuong, DonGia, GiamGia, TongTien)
        VALUES (@MaHD, @MaGoi, @MaHVGoi, 1, @Gia, 0, @Tong);
        -- Trigger cap nhat HOA_DON.TongTien tu chi tiet.

        -- Cap nhat bang tong hop theo Ngay + MaCN trong cung transaction.
        UPDATE dbo.TH_DOANH_THU_NGAY WITH (UPDLOCK, SERIALIZABLE)
           SET SoHoaDon = SoHoaDon + 1,
               DoanhThu = DoanhThu + @Tong
         WHERE Ngay = @Ngay AND MaCN = @MaCN;
        IF @@ROWCOUNT = 0
            INSERT dbo.TH_DOANH_THU_NGAY(Ngay, MaCN, SoHoaDon, DoanhThu)
            VALUES (@Ngay, @MaCN, 1, @Tong);

        INSERT dbo.LICH_SU_DIEM(ThoiDiem, DiemCong, MaHD, MaHV)
        VALUES (SYSDATETIME(), @Diem, @MaHD, @MaHV);
        UPDATE dbo.HOI_VIEN
           SET TongChiTieuNam = TongChiTieuNam + @Tong
         WHERE MaHV = @MaHV;
        COMMIT TRANSACTION;
        SELECT @MaHD AS MaHD, @MaHVGoi AS MaHVGoi, @Tong AS TongTien, @Diem AS DiemCong, N'Thanh toan thanh cong' AS KetQua;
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

ALTER DATABASE FitLifeHub SET RECOVERY SIMPLE;
GO
DISABLE TRIGGER dbo.trg_CHECK_IN_Validate ON dbo.CHECK_IN;
DISABLE TRIGGER dbo.trg_LICH_HEN_PT_Insert_Validate ON dbo.LICH_HEN_PT;
DISABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
DISABLE TRIGGER dbo.trg_LSL_ChongLan ON dbo.LICH_SU_LUONG;
DISABLE TRIGGER dbo.trg_CTHD_CapNhatTongHoaDon ON dbo.CHI_TIET_HOA_DON;
DISABLE TRIGGER dbo.trg_CTHD_KiemTraGoiVaHoiVien ON dbo.CHI_TIET_HOA_DON;
DISABLE TRIGGER dbo.trg_LICH_SU_DIEM_CongDiem ON dbo.LICH_SU_DIEM;
GO
/* 7. SINH DU LIEU KIEM THU CO TINH LAP LAI (DETERMINISTIC) */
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
SELECT CONVERT(INT,n) FROM Nums WHERE n <= 400000;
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
INSERT dbo.HANG_HOI_VIEN(TenHang,NguongChiTieuToiThieu)
VALUES (N'Dong',0),(N'Bac',5000000),(N'Vang',15000000),(N'Kim cuong',30000000),(N'VIP',60000000);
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
SELECT sp.MaSP,cn.MaCN,100 + ((sp.MaSP*7+cn.MaCN*13)%500)
FROM dbo.SAN_PHAM sp CROSS JOIN dbo.CHI_NHANH cn;
GO

-- 7.2 Nhan vien: 10.000 ho so; 6.000 PT, 2.000 le tan, 500 quan ly, con lai ban hang.
INSERT dbo.NHAN_VIEN(MaCN,HoTen,SDT,ChucVu,NgayVaoLam,TrangThai,LuongCoBan)
SELECT TOP (10000) ((n-1)%12)+1,
       CONCAT(N'Nhan vien ',FORMAT(n,'00000')),
       CONCAT('09',RIGHT('000000000'+CONVERT(varchar(9),n),9)),
       CASE WHEN n<=6000 THEN N'PT'
            WHEN n<=8000 THEN N'Le tan'
            WHEN n<=8500 THEN N'Quan ly chi nhanh'
            ELSE N'Nhan vien ban hang' END,
       '2024-01-01', N'Dang lam', 9000000 + (n%10)*100000
FROM #N WHERE n<=10000
ORDER BY n;
GO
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
CROSS APPLY dbo.fn_LuongTaiNgay(nv.MaNV,CONVERT(date,'2026-12-08')) l;
GO
INSERT dbo.HOA_HONG_PT(MucHoaHongBuoi,NgayHieuLuc)
VALUES (150000,'2024-01-01'),(180000,'2025-07-01'),(200000,'2026-03-15');
GO

-- 7.3 Hoi vien: 100.000 ho so.
INSERT dbo.HOI_VIEN(HoTen,SDT,Email,CCCD,GioiTinh,NgaySinh,NgayDangKy,TongChiTieuNam,MaHang,DiemLoyalty)
SELECT TOP (100000) CONCAT(N'Hoi vien ',FORMAT(n,'000000')),
       CONCAT('08',RIGHT('000000000'+CONVERT(varchar(9),n),9)),
       CONCAT('hv',n,'@fitlife.test'),
       RIGHT(REPLICATE('0',12)+CONVERT(varchar(12),n),12),
       CASE WHEN n%2=0 THEN N'Nam' ELSE N'Nu' END,
       DATEADD(DAY,-(7000+(n%9000)),CONVERT(date,'2026-12-08')),
       DATEADD(DAY,-(n%900),CONVERT(date,'2026-12-08')),
       (n%60)*100000,
       ((n-1)%5)+1,
       n%1500
FROM #N WHERE n<=100000
ORDER BY n;
GO

-- 7.4 80.000 luot dang ky goi; 15% con hieu luc, 85% la lich su het han/het buoi.
INSERT dbo.HOC_VIEN_GOI_TAP(MaHV,MaGoi,NgayBatDau,NgayHetHan,SoBuoiPTConLai,TrangThai)
SELECT TOP (80000) n.n,
       ((n.n-1)%10)+1,
       CASE WHEN n.n%100<15 THEN DATEADD(DAY,-(n.n%90),CONVERT(date,'2026-12-08'))
            ELSE DATEADD(DAY,-(240+(n.n%900)),CONVERT(date,'2026-12-08')) END,
       CASE WHEN n.n%100<15 THEN DATEADD(DAY,1+(n.n%45),CONVERT(date,'2026-12-08'))
            ELSE DATEADD(DAY,60+(n.n%180),DATEADD(DAY,-(240+(n.n%900)),CONVERT(date,'2026-12-08'))) END,
       CASE WHEN n.n%100<15 AND g.SoBuoiPT>0 THEN 1+(n.n%NULLIF(g.SoBuoiPT,0)) ELSE 0 END,
       CASE WHEN n.n%100<15 THEN N'ConHieuLuc' WHEN n.n%2=0 THEN N'HetHan' ELSE N'HetBuoi' END
FROM #N n
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=((n.n-1)%10)+1
WHERE n.n<=80000
ORDER BY n.n;
GO

-- Bao dam tai khoan mau HV1/HV2 co the demo day du luong dat lich PT.
INSERT dbo.HOC_VIEN_GOI_TAP(MaHV,MaGoi,NgayBatDau,NgayHetHan,SoBuoiPTConLai,TrangThai)
VALUES
    (1,7,CONVERT(date,'2026-12-29'),CONVERT(date,'2027-05-29'),14,N'ConHieuLuc'),
    (2,8,CONVERT(date,'2026-12-29'),CONVERT(date,'2027-05-29'),20,N'ConHieuLuc');
GO

-- 7.5 120 thiet bi: 10 thiet bi/chi nhanh; MaTB duoc gan co dinh tu 1 den 120.
SET IDENTITY_INSERT dbo.THIET_BI ON;
INSERT dbo.THIET_BI(MaTB,MaCN,TenTB,LoaiTB)
SELECT n,((n-1)%12)+1,CONCAT(N'Thiet bi check-in ',n),
       CASE WHEN n%3=0 THEN N'QR Scanner' WHEN n%3=1 THEN N'RFID' ELSE N'Kiosk' END
FROM #N WHERE n<=120;
SET IDENTITY_INSERT dbo.THIET_BI OFF;
GO

-- 7.6 360.000 lich hen PT, phan bo 60 lich/PT trong 24 thang, khong chong gio.
INSERT dbo.LICH_HEN_PT(MaPT,MaHV,MaCN,NgayGio,GioBatDau,GioKetThuc,TrangThai)
SELECT pt.MaPT,
       ((n.n-1)%100000)+1,
       ((pt.MaPT + p.PeriodNo*5 - 1)%12)+1,
       d.NgayTap,
       TIMEFROMPARTS(6+(pt.MaPT%10),0,0,0,0),
       TIMEFROMPARTS(7+(pt.MaPT%10),0,0,0,0),
       CASE WHEN n.n%100<85 THEN N'DaHoanThanh' ELSE N'DaHuy' END
FROM #N n
CROSS APPLY (SELECT ((n.n-1)%6000)+1 AS MaPT, (n.n-1)/6000 AS CycleNo) pt
CROSS APPLY (SELECT CONVERT(date,DATEADD(DAY,pt.CycleNo*12+(pt.MaPT%7),CONVERT(date,'2025-01-01'))) AS NgayTap) d
CROSS APPLY (SELECT (DATEDIFF(MONTH,CONVERT(date,'2024-01-01'),d.NgayTap)/4)+1 AS PeriodNo) p
WHERE n.n<=360000;
GO

-- 7.7 80.000 hoa don, 80.000 chi tiet hoa don, 80.000 dong lich su diem.
INSERT dbo.HOA_DON(NgayLap,TongTien,MaHV,MaNV,MaCN,HinhThucThanhToan)
SELECT TOP (80000) DATEADD(MINUTE,n.n%1440,DATEADD(DAY,n.n%730,CONVERT(datetime2(0),'2025-01-01'))),
       g.GiaTien,
       n.n,
       ((n.n-1)%10000)+1,
       ((n.n-1)%12)+1,
       CASE WHEN n.n%3=0 THEN N'Tien mat' WHEN n.n%3=1 THEN N'Chuyen khoan' ELSE N'The' END
FROM #N n
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=((n.n-1)%10)+1
WHERE n.n<=80000
ORDER BY n.n;
GO
INSERT dbo.CHI_TIET_HOA_DON(MaHD,MaGoi,MaHVGoi,SoLuong,DonGia,GiamGia,TongTien)
SELECT hvgt.MaHVGoi, hvgt.MaGoi, hvgt.MaHVGoi, 1, g.GiaTien, 0, g.GiaTien
FROM dbo.HOC_VIEN_GOI_TAP hvgt
JOIN dbo.GOI_DICH_VU g ON g.MaGoi=hvgt.MaGoi
WHERE hvgt.MaHVGoi<=80000;
GO
INSERT dbo.LICH_SU_DIEM(ThoiDiem,DiemCong,MaHD,MaHV)
SELECT hd.NgayLap, CONVERT(INT,FLOOR(hd.TongTien/10000.0)), hd.MaHD, hd.MaHV
FROM dbo.HOA_DON hd;
GO
-- Cap nhat tieu dung mo phong theo hoa don da phat sinh.
;WITH S AS (SELECT MaHV,SUM(TongTien) AS Tong FROM dbo.HOA_DON GROUP BY MaHV)
UPDATE hv SET TongChiTieuNam = hv.TongChiTieuNam + s.Tong
FROM dbo.HOI_VIEN hv JOIN S s ON s.MaHV=hv.MaHV;
GO

-- 7.8 360.000 check-in, co thoi gian vao/ra day du de test partition va index.
INSERT dbo.CHECK_IN(MaHV,MaTB,MaCN,ThoiGianVao,ThoiGianRa)
SELECT ((n.n-1)%100000)+1,
       ((n.n-1)%120)+1,
       (((n.n-1)%120)%12)+1,
       DATEADD(MINUTE,n.n%1440,DATEADD(DAY,(n.n-1)%730,CONVERT(datetime2(0),'2025-01-01'))),
       DATEADD(MINUTE,45,DATEADD(MINUTE,n.n%1440,DATEADD(DAY,(n.n-1)%730,CONVERT(datetime2(0),'2025-01-01'))))
FROM #N n WHERE n.n<=360000;
GO

-- 7.9 Tao du lieu bang tong hop tu hoa don goc (ngay + chi nhanh).
INSERT dbo.TH_DOANH_THU_NGAY(Ngay,MaCN,SoHoaDon,DoanhThu)
SELECT CONVERT(date,NgayLap),MaCN,COUNT(*),SUM(TongTien)
FROM dbo.HOA_DON
GROUP BY CONVERT(date,NgayLap),MaCN;
GO

/* Bat lai toan bo trigger sau khi nap hang loat (giong quy trinh Bao cao GD2 trang 42) */
ENABLE TRIGGER dbo.trg_CHECK_IN_Validate ON dbo.CHECK_IN;
ENABLE TRIGGER dbo.trg_LICH_HEN_PT_Insert_Validate ON dbo.LICH_HEN_PT;
ENABLE TRIGGER dbo.trg_LSCT_ChongLan ON dbo.LICH_SU_CONG_TAC;
ENABLE TRIGGER dbo.trg_LSL_ChongLan ON dbo.LICH_SU_LUONG;
ENABLE TRIGGER dbo.trg_CTHD_CapNhatTongHoaDon ON dbo.CHI_TIET_HOA_DON;
ENABLE TRIGGER dbo.trg_CTHD_KiemTraGoiVaHoiVien ON dbo.CHI_TIET_HOA_DON;
ENABLE TRIGGER dbo.trg_LICH_SU_DIEM_CongDiem ON dbo.LICH_SU_DIEM;
GO
-- Dong bo DiemLoyalty cho HOI_VIEN vi da tat trigger khi nap LICH_SU_DIEM
;WITH D AS (SELECT MaHV, SUM(DiemCong) AS TongDiem FROM dbo.LICH_SU_DIEM GROUP BY MaHV)
UPDATE hv SET DiemLoyalty = d.TongDiem FROM dbo.HOI_VIEN hv JOIN D d ON d.MaHV = hv.MaHV;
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
UNION ALL SELECT N'LICH_SU_LUONG', COUNT_BIG(*) FROM dbo.LICH_SU_LUONG
UNION ALL SELECT N'LICH_SU_CONG_TAC', COUNT_BIG(*) FROM dbo.LICH_SU_CONG_TAC
UNION ALL SELECT N'BANG_LUONG_THANG', COUNT_BIG(*) FROM dbo.BANG_LUONG_THANG
UNION ALL SELECT N'CHI_TIET_HOA_HONG', COUNT_BIG(*) FROM dbo.CHI_TIET_HOA_HONG
ORDER BY TenBang;
GO

/* 10. CAC TRUY VAN MAU DUNG DE DO PERFORMANCE (P1, P2, P3, HR) */
-- P1-Q1: tim goi con hieu luc cua mot hoi vien; dieu kien SARGable.
DECLARE @MaHV_Test INT = 1, @HomNay DATE = CONVERT(date,GETDATE());
SELECT MaHVGoi, MaGoi, NgayBatDau, NgayHetHan, SoBuoiPTConLai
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
-- EXEC dbo.sp_CheckOut_HoiVien @MaHV=1;
-- EXEC dbo.sp_DatLichHenPT @MaPT=1,@MaHV=7,@MaCN=10,@NgayGio='2026-12-10',@GioBatDau='18:00',@GioKetThuc='19:00';
-- EXEC dbo.sp_DieuChuyenNhanVien @MaNV=1,@MaCN_Moi=2,@NgayChuyen='2027-01-01',@ChucVuMoi=N'PT';
-- EXEC dbo.sp_CapNhatLuong @MaNV=1,@MucLuongMoi=15000000,@NgayHieuLuc='2027-01-01';
-- EXEC dbo.sp_ThanhToanGoiTap @MaHV=90001,@MaNV=1,@MaCN=1,@MaGoi=1,@HinhThucThanhToan=N'Chuyen khoan';
-- EXEC dbo.sp_DieuChinhTonKho @MaSP=1,@MaCN=1,@SoLuongThayDoi=-1;
-- EXEC dbo.sp_TinhLuongThang @Thang=12,@Nam=2026;

/* 12. KIEM TRA KHOA NGOAI MOI CO DU LIEU HOP LE KHONG */
DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS;
GO
-- Dem so partition co du lieu cua CHECK_IN.
SELECT p.partition_number, p.rows
FROM sys.partitions p
WHERE p.object_id=OBJECT_ID(N'dbo.CHECK_IN') AND p.index_id=1
ORDER BY p.partition_number;
GO

PRINT N'Hoan tat tao FitLifeHub_GD2_Demo. Hay xem ket qua dem dong va thu chay tung procedure o muc 11.';
GO

