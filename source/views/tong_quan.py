import streamlit as st

from db import query

COUNT_SQL = """
SELECT 'CHI_NHANH' AS Bang, COUNT(*) AS SoDong FROM dbo.CHI_NHANH
UNION ALL SELECT 'NHAN_VIEN', COUNT(*) FROM dbo.NHAN_VIEN
UNION ALL SELECT 'LICH_SU_CONG_TAC', COUNT(*) FROM dbo.LICH_SU_CONG_TAC
UNION ALL SELECT 'LICH_SU_LUONG', COUNT(*) FROM dbo.LICH_SU_LUONG
UNION ALL SELECT 'HOA_HONG_PT', COUNT(*) FROM dbo.HOA_HONG_PT
UNION ALL SELECT 'BANG_LUONG_THANG', COUNT(*) FROM dbo.BANG_LUONG_THANG
UNION ALL SELECT 'CHI_TIET_HOA_HONG', COUNT(*) FROM dbo.CHI_TIET_HOA_HONG
UNION ALL SELECT 'LICH_HEN_PT', COUNT(*) FROM dbo.LICH_HEN_PT
"""


def render():
    st.header("Tổng quan")
    st.write(
        "Ứng dụng mô phỏng các chức năng của phân hệ Nhân sự và Điều chuyển, "
        "kèm công cụ đo hiệu năng trước/sau khi áp dụng giải pháp (index, clustered PK)."
    )
    df = query(COUNT_SQL)
    st.success("Kết nối cơ sở dữ liệu thành công.")
    st.subheader("Số dòng các bảng")
    st.dataframe(df)
