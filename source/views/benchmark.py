import datetime as dt

import pandas as pd
import streamlit as st

from db import DbError, measure, query

NS1_POINT = (
    "SELECT MaCN FROM dbo.{t} WHERE MaNV = ? AND NgayBatDau <= ? "
    "AND (NgayKetThuc IS NULL OR NgayKetThuc >= ?)"
)
NS1_REVERSE = (
    "SELECT MaNV FROM dbo.{t} WHERE MaCN = ? AND ChucVu = 'PT' AND NgayBatDau <= ? "
    "AND (NgayKetThuc IS NULL OR NgayKetThuc >= ?)"
)
NS5_SQL = (
    "SELECT MaNV, HoTen, SDT, TrangThai FROM dbo.NHAN_VIEN {hint} "
    "WHERE MaCN = ? AND ChucVu = ? AND TrangThai = 'Dang lam'"
)
NS6_SQL = (
    "SELECT MaCN, COUNT(DISTINCT MaNV) AS SoPT, SUM(SoBuoi) AS TongBuoi, SUM(ThanhTien) AS TongHoaHong "
    "FROM dbo.CHI_TIET_HOA_HONG {hint} WHERE Nam = ? AND Thang = ? GROUP BY MaCN"
)
SAI_SQL = """
SELECT COUNT(*) AS TongBuoi,
       SUM(CASE WHEN nv.MaCN <> b.MaCN THEN 1 ELSE 0 END) AS Sai_ThietKeCu,
       SUM(CASE WHEN ct.MaCN <> b.MaCN THEN 1 ELSE 0 END) AS Sai_ThietKeMoi
FROM dbo.v_BuoiPT_HoanThanh b
JOIN dbo.NHAN_VIEN nv ON nv.MaNV = b.MaPT
JOIN dbo.LICH_SU_CONG_TAC ct ON ct.MaNV = b.MaPT AND b.NgayTap >= ct.NgayBatDau
 AND (ct.NgayKetThuc IS NULL OR b.NgayTap <= ct.NgayKetThuc)
WHERE b.NgayGio >= ? AND b.NgayGio < ?
"""

OPTIONS = [
    "NS1a - Chi nhánh của PT tại ngày t (heap so với clustered PK)",
    "NS1c - Chi nhánh X có PT nào tại ngày t (heap so với IX_LSCT_MACN_THOIGIAN)",
    "NS5 - Danh sách NV theo chi nhánh và chức vụ (quét PK so với IX_NV_MACN_CHUCVU)",
    "NS6 - Báo cáo hoa hồng theo kỳ (quét PK so với IX_CTHH_KY_CN)",
]


def _build(option: str):
    """Tra ve (nhan_truoc, sql_truoc, nhan_sau, sql_sau, tham_so)."""
    if option.startswith("NS1a"):
        ma = st.text_input("Mã NV", "NV00001")
        ngay = st.date_input("Ngày", dt.date(2026, 6, 15))
        p = (ma, ngay, ngay)
        return ("LSCT_HEAP (không index)", NS1_POINT.format(t="LSCT_HEAP"),
                "LICH_SU_CONG_TAC (clustered PK)", NS1_POINT.format(t="LICH_SU_CONG_TAC"), p)
    if option.startswith("NS1c"):
        cn = st.text_input("Mã chi nhánh", "CN03")
        ngay = st.date_input("Ngày", dt.date(2026, 6, 15))
        p = (cn, ngay, ngay)
        return ("LSCT_HEAP (không index)", NS1_REVERSE.format(t="LSCT_HEAP"),
                "LICH_SU_CONG_TAC (IX_LSCT_MACN_THOIGIAN)", NS1_REVERSE.format(t="LICH_SU_CONG_TAC"), p)
    if option.startswith("NS5"):
        cn = st.text_input("Mã chi nhánh", "CN05")
        cv = st.selectbox("Chức vụ", ["PT", "Le tan", "Quan ly chi nhanh", "Nhan vien ban hang"])
        p = (cn, cv)
        return ("Ép quét clustered PK", NS5_SQL.format(hint="WITH (INDEX(PK_NHAN_VIEN))"),
                "Dùng IX_NV_MACN_CHUCVU", NS5_SQL.format(hint=""), p)
    c1, c2 = st.columns(2)
    thang = c1.number_input("Tháng", 1, 12, 10)
    nam = c2.number_input("Năm", 2000, 2100, 2026)
    p = (int(nam), int(thang))
    return ("Ép quét clustered PK", NS6_SQL.format(hint="WITH (INDEX(PK_CHI_TIET_HOA_HONG))"),
            "Dùng IX_CTHH_KY_CN", NS6_SQL.format(hint=""), p)


def render():
    st.header("Đo hiệu năng trước/sau")
    st.caption(
        "Mỗi phương án chạy lặp lại N lần. Logical reads lấy từ sys.dm_exec_sessions nên là số xấp xỉ "
        "để so sánh tương đối; số liệu đưa vào báo cáo nên lấy từ SET STATISTICS IO."
    )
    option = st.selectbox("Kịch bản", OPTIONS)
    repeat = st.slider("Số lần lặp", 1, 500, 50)
    lbl_b, sql_b, lbl_a, sql_a, params = _build(option)

    if st.button("Chạy so sánh"):
        try:
            with st.spinner("Đang đo..."):
                rb = measure(sql_b, params, repeat)
                ra = measure(sql_a, params, repeat)
        except DbError as exc:
            st.error(f"Không đo được: {exc}. Nếu thiếu bảng LSCT_HEAP, hãy chạy khối 0 của file 03_kich_ban_kiem_thu.sql.")
            return
        df = pd.DataFrame([
            {"Phương án": "Trước: " + lbl_b, "Số dòng": rb["rows"], "ms trung bình": round(rb["ms_avg"], 3),
             "Logical reads trung bình": round(rb["reads_avg"], 1)},
            {"Phương án": "Sau: " + lbl_a, "Số dòng": ra["rows"], "ms trung bình": round(ra["ms_avg"], 3),
             "Logical reads trung bình": round(ra["reads_avg"], 1)},
        ])
        st.dataframe(df)
        st.bar_chart(df.set_index("Phương án")["Logical reads trung bình"])
        with st.expander("Câu lệnh SQL đã chạy"):
            st.code(sql_b, language="sql")
            st.code(sql_a, language="sql")

    st.divider()
    st.subheader("Kiểm tra tính đúng đắn")
    st.caption("So sánh gán chi nhánh bằng NHAN_VIEN.MaCN (thiết kế cũ) với LICH_SU_CONG_TAC (thiết kế mới).")
    c1, c2 = st.columns(2)
    d1 = c1.date_input("Từ ngày", dt.date(2026, 10, 1))
    d2 = c2.date_input("Đến ngày (không gồm)", dt.date(2026, 11, 1))
    if st.button("Kiểm tra"):
        try:
            st.dataframe(query(SAI_SQL, (d1, d2)))
        except DbError as exc:
            st.error(f"Lỗi: {exc}")
