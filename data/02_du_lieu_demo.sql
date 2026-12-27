/* Chạy SAU DATA.sql và 01_bo_sung_schema.sql.
   Đưa dữ liệu mô phỏng về đúng như các màn hình mẫu:
   - Nhân viên Trần Minh Anh (nhân viên bán hàng) tại FitLife Quận 1 (CN01)
   - 7 sản phẩm của chi nhánh 1 với tồn kho như màn "Tồn kho chi nhánh"
   - Hội viên Lê Quốc Bảo (0901 234 567), hạng Gold, 128 điểm, 3 gói tập
   - 12 hóa đơn bán hàng trong ngày hôm nay cho trang chủ
   Có thể chạy lại: phần tồn kho/sản phẩm được đặt lại, phần hội viên + hóa đơn chỉ tạo 1 lần. */
USE FitLifeHub;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

/* 1. Chi nhánh + hạng hội viên (tên hạng theo màn hình: Gold...) */
UPDATE dbo.CHI_NHANH SET TenCN = N'FitLife Quận 1', DiaChi = N'Quận 1, TP. Hồ Chí Minh' WHERE MaCN = 1;

UPDATE dbo.HANG_HOI_VIEN SET TenHang = N'Bronze',  NguongChiTieuToiThieu = 0         WHERE MaHang = 1;
UPDATE dbo.HANG_HOI_VIEN SET TenHang = N'Silver',  NguongChiTieuToiThieu = 5000000   WHERE MaHang = 2;
UPDATE dbo.HANG_HOI_VIEN SET TenHang = N'Gold',    NguongChiTieuToiThieu = 10000000  WHERE MaHang = 3;
UPDATE dbo.HANG_HOI_VIEN SET TenHang = N'Diamond', NguongChiTieuToiThieu = 30000000  WHERE MaHang = 4;
UPDATE dbo.HANG_HOI_VIEN SET TenHang = N'VIP',     NguongChiTieuToiThieu = 60000000  WHERE MaHang = 5;

/* 2. Nhân viên bán hàng đăng nhập (1 nhân viên bán hàng đang ở chi nhánh 1) */
IF NOT EXISTS (SELECT 1 FROM dbo.NHAN_VIEN WHERE HoTen = N'Trần Minh Anh')
BEGIN
    UPDATE dbo.NHAN_VIEN
       SET HoTen = N'Trần Minh Anh', ChucVu = N'Nhân viên bán hàng'
     WHERE MaNV = (SELECT TOP (1) MaNV FROM dbo.NHAN_VIEN
                   WHERE MaCN = 1 AND ChucVu LIKE N'Nhan vien ban hang%' ORDER BY MaNV);
END;

/* 3. Sản phẩm + tồn kho chi nhánh 1 (chi nhánh chỉ kinh doanh 7 mặt hàng này) */
IF OBJECT_ID('tempdb..#P') IS NOT NULL DROP TABLE #P;
CREATE TABLE #P (MaSP INT PRIMARY KEY, TenSP NVARCHAR(150), Loai NVARCHAR(50), GiaBan DECIMAL(18,2), Muc INT, Ton INT);
INSERT #P VALUES
 (1,  N'Whey protein 2 kg Chocolate', N'Whey protein', 1400000, 10, 4),
 (2,  N'Whey protein 1 kg Vanilla',   N'Whey protein',  900000, 10, 18),
 (3,  N'Whey protein 2 kg Vanilla',   N'Whey protein', 1400000, 10, 11),
 (10, N'Bình nước 750 ml',            N'Bình nước',     180000, 10, 6),
 (11, N'Bình nước shaker 600 ml',     N'Bình nước',     150000, 10, 25),
 (20, N'Thảm yoga 6 mm',              N'Thảm yoga',     280000,  5, 3),
 (21, N'Thảm yoga 10 mm',             N'Thảm yoga',     350000,  5, 0);

UPDATE sp SET TenSP = p.TenSP, Loai = p.Loai, GiaBan = p.GiaBan, MucTonToiThieu = p.Muc
FROM dbo.SAN_PHAM sp JOIN #P p ON p.MaSP = sp.MaSP;

DELETE FROM dbo.TON_KHO WHERE MaCN = 1 AND MaSP NOT IN (SELECT MaSP FROM #P);

MERGE dbo.TON_KHO WITH (HOLDLOCK) AS t
USING (SELECT MaSP, 1 AS MaCN, Ton FROM #P) AS s ON t.MaSP = s.MaSP AND t.MaCN = s.MaCN
WHEN MATCHED THEN UPDATE SET SoLuongTon = s.Ton
WHEN NOT MATCHED THEN INSERT (MaSP, MaCN, SoLuongTon) VALUES (s.MaSP, s.MaCN, s.Ton);

/* 4. Hội viên mẫu + gói tập + hóa đơn trong ngày (chỉ tạo 1 lần) */
IF NOT EXISTS (SELECT 1 FROM dbo.HOI_VIEN WHERE SDT = '0901234567')
BEGIN
    DECLARE @hGold INT = (SELECT MaHang FROM dbo.HANG_HOI_VIEN WHERE TenHang = N'Gold');
    DECLARE @hSilver INT = (SELECT MaHang FROM dbo.HANG_HOI_VIEN WHERE TenHang = N'Silver');
    DECLARE @hBronze INT = (SELECT MaHang FROM dbo.HANG_HOI_VIEN WHERE TenHang = N'Bronze');

    -- Gói dịch vụ khớp tên trên màn hình
    UPDATE dbo.GOI_DICH_VU SET TenGoi = N'Gói Gym 12 tháng' WHERE MaGoi = 4;
    IF NOT EXISTS (SELECT 1 FROM dbo.GOI_DICH_VU WHERE TenGoi = N'Gói PT 1-1')
        INSERT dbo.GOI_DICH_VU(TenGoi, LoaiGoi, ThoiHanThang, SoBuoiPT, GiaTien, TrangThai)
        VALUES (N'Gói PT 1-1', N'PT 1-1', 6, 10, 3200000, N'Dang kinh doanh');
    IF NOT EXISTS (SELECT 1 FROM dbo.GOI_DICH_VU WHERE TenGoi = N'Vé Spa lẻ')
        INSERT dbo.GOI_DICH_VU(TenGoi, LoaiGoi, ThoiHanThang, SoBuoiPT, GiaTien, TrangThai)
        VALUES (N'Vé Spa lẻ', N'Spa', 1, 0, 180000, N'Dang kinh doanh');
    DECLARE @gGym INT = 4,
            @gPT  INT = (SELECT MaGoi FROM dbo.GOI_DICH_VU WHERE TenGoi = N'Gói PT 1-1'),
            @gSpa INT = (SELECT MaGoi FROM dbo.GOI_DICH_VU WHERE TenGoi = N'Vé Spa lẻ');

    INSERT dbo.HOI_VIEN(HoTen, SDT, GioiTinh, NgaySinh, NgayDangKy, TongChiTieuNam, MaHang, DiemLoyalty)
    VALUES (N'Lê Quốc Bảo',   '0901234567', N'Nam', '1995-06-20', '2025-03-12', 12800000, @hGold,   128),
           (N'Phạm Thu Hà',   '0902345678', N'Nu',  '1998-02-14', '2025-06-01',  3200000, @hBronze,  32),
           (N'Võ Minh Khoa',  '0903456789', N'Nam', '1992-11-03', '2025-08-15',  6400000, @hSilver,  64),
           (N'Đặng Ngọc Lan', '0904567890', N'Nu',  '2000-09-27', '2025-10-09',  1800000, @hBronze,  18),
           (N'Bùi Gia Huy',   '0905678901', N'Nam', '1997-04-18', '2026-01-20',  5200000, @hSilver,  52);

    DECLARE @maBao INT = (SELECT MaHV FROM dbo.HOI_VIEN WHERE SDT = '0901234567');
    INSERT dbo.HOC_VIEN_GOI_TAP(MaHV, MaGoi, NgayBatDau, NgayHetHan, SoBuoiPTConLai, TrangThai)
    VALUES (@maBao, @gGym, '2026-03-18', '2027-03-18', 0, N'ConHieuLuc'),
           (@maBao, @gPT,  '2026-09-01', '2027-03-01', 6, N'ConHieuLuc'),
           (@maBao, @gSpa, '2026-06-01', '2026-08-01', 0, N'HetBuoi');

    DECLARE @maNV INT = (SELECT MaNV FROM dbo.NHAN_VIEN WHERE HoTen = N'Trần Minh Anh');

    -- Lịch sử mua hàng cũ của Lê Quốc Bảo
    INSERT dbo.HOA_DON(NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan, GiamGiaPhanTram)
    VALUES ('2026-11-21T09:30:00',  860000, @maBao, @maNV, 1, N'Tiền mặt', 0),
           ('2026-11-02T18:10:00', 2400000, @maBao, @maNV, 1, N'Thẻ',      0);

    -- 12 hóa đơn hôm nay: Tiền mặt 5, VNPay 4, Thẻ 3
    IF OBJECT_ID('tempdb..#Inv') IS NOT NULL DROP TABLE #Inv;
    IF OBJECT_ID('tempdb..#Line') IS NOT NULL DROP TABLE #Line;
    CREATE TABLE #Inv (Seq INT PRIMARY KEY, Gio TIME(0), SDT VARCHAR(15), MaHV INT, Giam DECIMAL(5,2), HT NVARCHAR(40));
    CREATE TABLE #Line (Seq INT, MaSP INT, SL INT);
    INSERT #Inv(Seq, Gio, SDT, MaHV, Giam, HT) VALUES
     (1,  '10:42', '0901234567', NULL, 5,  N'VNPay'),
     (2,  '10:15', '0902345678', NULL, 0,  N'Tiền mặt'),
     (3,  '09:58', '0903456789', NULL, 10, N'Thẻ'),
     (4,  '09:31', '0904567890', NULL, 0,  N'Tiền mặt'),
     (5,  '09:05', '0905678901', NULL, 5,  N'VNPay'),
     (6,  '08:47', NULL, 206, 0,  N'Tiền mặt'),
     (7,  '08:30', NULL, 207, 0,  N'VNPay'),
     (8,  '08:12', NULL, 208, 5,  N'Thẻ'),
     (9,  '07:55', NULL, 209, 0,  N'Tiền mặt'),
     (10, '07:20', NULL, 210, 10, N'VNPay'),
     (11, '06:50', NULL, 211, 0,  N'Thẻ'),
     (12, '06:25', NULL, 212, 0,  N'Tiền mặt');
    UPDATE i SET MaHV = hv.MaHV FROM #Inv i JOIN dbo.HOI_VIEN hv ON hv.SDT = i.SDT WHERE i.MaHV IS NULL;
    INSERT #Line(Seq, MaSP, SL) VALUES
     (1,1,1),(2,20,1),(2,10,1),(3,2,1),(4,10,1),(5,1,1),(5,20,1),(6,11,2),(7,3,1),
     (8,10,2),(8,11,1),(9,21,1),(10,2,2),(10,11,1),(11,20,2),(12,10,1),(12,11,1);

    DECLARE @s INT = 1, @maHD INT, @sub DECIMAL(18,2), @tong DECIMAL(18,2), @giam DECIMAL(5,2);
    WHILE @s <= 12
    BEGIN
        SELECT @sub = SUM(sp.GiaBan * l.SL) FROM #Line l JOIN dbo.SAN_PHAM sp ON sp.MaSP = l.MaSP WHERE l.Seq = @s;
        SELECT @giam = Giam FROM #Inv WHERE Seq = @s;
        SET @tong = ROUND(@sub * (100 - @giam) / 100, 0);

        INSERT dbo.HOA_DON(NgayLap, TongTien, MaHV, MaNV, MaCN, HinhThucThanhToan, GiamGiaPhanTram)
        SELECT DATEADD(SECOND, DATEDIFF(SECOND, CONVERT(time(0), '00:00:00'), Gio),
                       CAST(CAST(SYSDATETIME() AS date) AS datetime2(0))),
               @tong, MaHV, @maNV, 1, HT, Giam
        FROM #Inv WHERE Seq = @s;
        SET @maHD = CONVERT(INT, SCOPE_IDENTITY());

        INSERT dbo.CHI_TIET_HOA_DON_SP(MaHD, MaSP, SoLuong, DonGia, ThanhTien)
        SELECT @maHD, l.MaSP, l.SL, sp.GiaBan, sp.GiaBan * l.SL
        FROM #Line l JOIN dbo.SAN_PHAM sp ON sp.MaSP = l.MaSP WHERE l.Seq = @s;
        SET @s += 1;
    END;

    -- Đồng bộ bảng tổng hợp doanh thu ngày của chi nhánh 1
    DELETE FROM dbo.TH_DOANH_THU_NGAY WHERE MaCN = 1 AND Ngay = CAST(SYSDATETIME() AS date);
    INSERT dbo.TH_DOANH_THU_NGAY(Ngay, MaCN, SoHoaDon, DoanhThu)
    SELECT CAST(NgayLap AS date), MaCN, COUNT(*), SUM(TongTien)
    FROM dbo.HOA_DON
    WHERE MaCN = 1 AND NgayLap >= CAST(CAST(SYSDATETIME() AS date) AS datetime2(0))
    GROUP BY CAST(NgayLap AS date), MaCN;
END;

COMMIT TRANSACTION;
GO
PRINT N'Đã nạp dữ liệu mô phỏng cho màn hình nhân viên bán hàng.';
GO
