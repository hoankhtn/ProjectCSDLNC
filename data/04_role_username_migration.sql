/* Chạy sau 02_TaiKhoan_NhatKy.sql để cập nhật database hiện có.
   Hỗ trợ thêm LeTan/NVBH và chuẩn hóa username theo hậu tố vai trò. */
USE FitLifeHub;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

BEGIN TRY
    BEGIN TRANSACTION;

    IF EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.TAI_KHOAN') AND name = N'CK_TK_VaiTro'
    )
        ALTER TABLE dbo.TAI_KHOAN DROP CONSTRAINT CK_TK_VaiTro;

    ALTER TABLE dbo.TAI_KHOAN
        ADD CONSTRAINT CK_TK_VaiTro
        CHECK (VaiTro IN ('QuanLy', 'PT', 'HoiVien', 'LeTan', 'NVBH'));

    IF EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.TAI_KHOAN') AND name = N'CK_TK_LienKet'
    )
        ALTER TABLE dbo.TAI_KHOAN DROP CONSTRAINT CK_TK_LienKet;

    ALTER TABLE dbo.TAI_KHOAN
        ADD CONSTRAINT CK_TK_LienKet CHECK (
            (VaiTro IN ('PT', 'LeTan', 'NVBH') AND MaNV IS NOT NULL AND MaHV IS NULL) OR
            (VaiTro = 'HoiVien' AND MaHV IS NOT NULL AND MaNV IS NULL) OR
            (VaiTro = 'QuanLy' AND MaHV IS NULL)
        );

    IF EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.TAI_KHOAN') AND name = N'UX_TK_MaNV')
        DROP INDEX UX_TK_MaNV ON dbo.TAI_KHOAN;

    CREATE UNIQUE INDEX UX_TK_MaNV ON dbo.TAI_KHOAN(MaNV) WHERE MaNV IS NOT NULL;

    IF EXISTS (
        SELECT 1
        FROM dbo.TAI_KHOAN tk
        CROSS APPLY (VALUES (
            CASE tk.VaiTro
                WHEN 'QuanLy' THEN '@QLCN'
                WHEN 'HoiVien' THEN '@HV'
                WHEN 'PT' THEN '@HLV'
                WHEN 'LeTan' THEN '@LT'
                WHEN 'NVBH' THEN '@NVBH'
            END
        )) roleSuffix(suffix)
        WHERE LEN(CASE WHEN CHARINDEX('@', tk.TenDangNhap) > 0
                       THEN LEFT(tk.TenDangNhap, CHARINDEX('@', tk.TenDangNhap) - 1)
                       ELSE tk.TenDangNhap END) + LEN(roleSuffix.suffix) > 50
    )
        THROW 51020, 'Co username qua dai de them hau to vai tro; hay rut gon truoc khi chay migration.', 1;

    IF EXISTS (
        SELECT 1
        FROM dbo.TAI_KHOAN tk
        CROSS APPLY (VALUES (
            LOWER(CASE WHEN CHARINDEX('@', tk.TenDangNhap) > 0
                       THEN LEFT(tk.TenDangNhap, CHARINDEX('@', tk.TenDangNhap) - 1)
                       ELSE tk.TenDangNhap END) +
            CASE tk.VaiTro
                WHEN 'QuanLy' THEN '@QLCN'
                WHEN 'HoiVien' THEN '@HV'
                WHEN 'PT' THEN '@HLV'
                WHEN 'LeTan' THEN '@LT'
                WHEN 'NVBH' THEN '@NVBH'
            END
        )) normalized(targetName)
        GROUP BY normalized.targetName
        HAVING COUNT(*) > 1
    )
        THROW 51021, 'Username sau khi them hau to bi trung; can doi username trung truoc khi chay migration.', 1;

    UPDATE tk
       SET TenDangNhap = normalized.targetName
    FROM dbo.TAI_KHOAN tk
    CROSS APPLY (VALUES (
        LOWER(CASE WHEN CHARINDEX('@', tk.TenDangNhap) > 0
                   THEN LEFT(tk.TenDangNhap, CHARINDEX('@', tk.TenDangNhap) - 1)
                   ELSE tk.TenDangNhap END) +
        CASE tk.VaiTro
            WHEN 'QuanLy' THEN '@QLCN'
            WHEN 'HoiVien' THEN '@HV'
            WHEN 'PT' THEN '@HLV'
            WHEN 'LeTan' THEN '@LT'
            WHEN 'NVBH' THEN '@NVBH'
        END
    )) normalized(targetName)
    WHERE tk.TenDangNhap <> normalized.targetName;

    COMMIT TRANSACTION;
    PRINT N'Đã cập nhật vai trò và hậu tố username.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
