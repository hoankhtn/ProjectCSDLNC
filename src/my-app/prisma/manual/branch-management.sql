SET XACT_ABORT ON;

BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.CHI_NHANH', N'MaCNCode') IS NULL
BEGIN
    ALTER TABLE dbo.CHI_NHANH ADD MaCNCode VARCHAR(20) NULL;
END;

EXEC sys.sp_executesql N'
    UPDATE dbo.CHI_NHANH
    SET MaCNCode = ''CN'' + RIGHT(
        ''00'' + CONVERT(VARCHAR(10), MaCN),
        CASE WHEN MaCN < 10 THEN 2 ELSE LEN(CONVERT(VARCHAR(10), MaCN)) END
    )
    WHERE MaCNCode IS NULL;

    IF EXISTS (
        SELECT MaCNCode
        FROM dbo.CHI_NHANH
        GROUP BY MaCNCode
        HAVING COUNT(*) > 1
    )
        THROW 51040, N''MaCNCode bi trung; khong the tao unique constraint.'', 1;
';

IF EXISTS (
    SELECT 1
    FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.CHI_NHANH')
      AND name = N'MaCNCode'
      AND is_nullable = 1
)
    EXEC sys.sp_executesql N'ALTER TABLE dbo.CHI_NHANH ALTER COLUMN MaCNCode VARCHAR(20) NOT NULL;';

IF NOT EXISTS (
    SELECT 1 FROM sys.key_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.CHI_NHANH')
      AND name = N'UQ_CHI_NHANH_MaCNCode'
)
    EXEC sys.sp_executesql N'
        ALTER TABLE dbo.CHI_NHANH
        ADD CONSTRAINT UQ_CHI_NHANH_MaCNCode UNIQUE (MaCNCode);
    ';

IF COL_LENGTH(N'dbo.CHI_NHANH', N'TrangThai') IS NULL
    ALTER TABLE dbo.CHI_NHANH
    ADD TrangThai NVARCHAR(20) NOT NULL
        CONSTRAINT DF_CHI_NHANH_TrangThai DEFAULT N'active' WITH VALUES;

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.CHI_NHANH')
      AND name = N'CK_CHI_NHANH_TrangThai'
)
    EXEC sys.sp_executesql N'
        ALTER TABLE dbo.CHI_NHANH
        ADD CONSTRAINT CK_CHI_NHANH_TrangThai
        CHECK (TrangThai IN (N''active'', N''paused'', N''deleted''));
    ';

COMMIT TRANSACTION;
