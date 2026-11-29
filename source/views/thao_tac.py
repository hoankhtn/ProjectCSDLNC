import datetime as dt

import streamlit as st

from db import DbError, call_proc, query

CHUC_VU = ["PT", "Le tan", "Quan ly chi nhanh", "Nhan vien ban hang"]


def _hien_hien_tai(ma: str):
    df = query(
        "SELECT MaNV, HoTen, MaCN, ChucVu, LuongCoBan, TrangThai FROM dbo.NHAN_VIEN WHERE MaNV = ?",
        (ma,),
    )
    if df.empty:
        st.warning("Không tìm thấy nhân viên.")
        return False
    st.dataframe(df)
    return True


def render():
    st.header("Điều chuyển, đổi lương, nghỉ việc")
    st.caption("Mọi thao tác đi qua stored procedure (transaction + khóa + trigger chống chồng lấn).")
    chi_nhanh = query("SELECT MaCN FROM dbo.CHI_NHANH ORDER BY MaCN")["MaCN"].tolist()
    tab1, tab2, tab3 = st.tabs(["Điều chuyển", "Đổi lương", "Nghỉ việc"])

    with tab1:
        ma = st.text_input("Mã nhân viên", "NV00001", key="dc_ma")
        if _hien_hien_tai(ma):
            c1, c2, c3 = st.columns(3)
            cn = c1.selectbox("Chi nhánh mới", chi_nhanh, key="dc_cn")
            cv = c2.selectbox("Chức vụ mới", CHUC_VU, key="dc_cv")
            ngay = c3.date_input("Ngày hiệu lực", value=dt.date.today(), key="dc_ngay")
            if st.button("Điều chuyển"):
                try:
                    call_proc("EXEC dbo.sp_DieuChuyenNhanVien @MaNV=?, @MaCN_Moi=?, @ChucVuMoi=?, @NgayBatDau=?",
                              (ma, cn, cv, ngay))
                    st.success("Đã điều chuyển.")
                except DbError as exc:
                    st.error(f"Bị từ chối: {exc}")
            st.markdown("**Lịch sử công tác**")
            st.dataframe(query(
                "SELECT NgayBatDau, NgayKetThuc, MaCN, ChucVu FROM dbo.LICH_SU_CONG_TAC "
                "WHERE MaNV = ? ORDER BY NgayBatDau DESC", (ma,)))

    with tab2:
        ma = st.text_input("Mã nhân viên", "NV00001", key="l_ma")
        if _hien_hien_tai(ma):
            c1, c2 = st.columns(2)
            muc = c1.number_input("Mức lương mới", min_value=1.0, value=10_000_000.0, step=100_000.0)
            ngay = c2.date_input("Ngày hiệu lực", value=dt.date.today(), key="l_ngay")
            if st.button("Cập nhật lương"):
                try:
                    call_proc("EXEC dbo.sp_CapNhatLuong @MaNV=?, @MucLuongMoi=?, @NgayHieuLuc=?", (ma, muc, ngay))
                    st.success("Đã cập nhật lương.")
                except DbError as exc:
                    st.error(f"Bị từ chối: {exc}")
            st.markdown("**Lịch sử lương**")
            st.dataframe(query(
                "SELECT NgayHieuLuc, NgayHetHieuLuc, MucLuong FROM dbo.LICH_SU_LUONG "
                "WHERE MaNV = ? ORDER BY NgayHieuLuc DESC", (ma,)))

    with tab3:
        ma = st.text_input("Mã nhân viên", "", key="nv_ma")
        if ma and _hien_hien_tai(ma):
            ngay = st.date_input("Ngày nghỉ", value=dt.date.today(), key="nv_ngay")
            if st.button("Xác nhận nghỉ việc"):
                try:
                    call_proc("EXEC dbo.sp_NghiViec @MaNV=?, @NgayNghi=?", (ma, ngay))
                    st.success("Đã cho nghỉ việc (xóa mềm: giữ nguyên lịch sử).")
                except DbError as exc:
                    st.error(f"Bị từ chối: {exc}")
