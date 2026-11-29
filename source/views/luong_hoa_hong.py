import streamlit as st

from db import DbError, call_proc, query


def render():
    st.header("Lương và hoa hồng PT")
    tab1, tab2, tab3 = st.tabs(["Tính lương tháng", "Báo cáo hoa hồng theo chi nhánh", "Phiếu lương nhân viên"])

    with tab1:
        c1, c2 = st.columns(2)
        thang = c1.number_input("Tháng", 1, 12, 10, key="tl_thang")
        nam = c2.number_input("Năm", 2000, 2100, 2026, key="tl_nam")
        st.caption("Tính lại toàn bộ kỳ: xóa bảng lương và chi tiết hoa hồng của kỳ rồi ghi lại.")
        if st.button("Chạy sp_TinhLuongThang"):
            try:
                with st.spinner("Đang tính lương..."):
                    df, ms = call_proc("EXEC dbo.sp_TinhLuongThang @Thang=?, @Nam=?, @InKetQua=1",
                                       (int(thang), int(nam)))
                st.success(f"Hoàn tất sau {ms:,.0f} ms")
                if df is not None:
                    st.dataframe(df)
            except DbError as exc:
                st.error(f"Lỗi khi tính lương: {exc}")

    with tab2:
        c1, c2 = st.columns(2)
        thang = c1.number_input("Tháng", 1, 12, 10, key="bc_thang")
        nam = c2.number_input("Năm", 2000, 2100, 2026, key="bc_nam")
        df = query(
            "SELECT MaCN, COUNT(DISTINCT MaNV) AS SoPT, SUM(SoBuoi) AS TongBuoi, SUM(ThanhTien) AS TongHoaHong "
            "FROM dbo.CHI_TIET_HOA_HONG WHERE Nam = ? AND Thang = ? GROUP BY MaCN ORDER BY MaCN",
            (int(nam), int(thang)),
        )
        st.caption(f"{len(df)} chi nhánh - {df.attrs['ms']:.1f} ms")
        st.dataframe(df)
        if not df.empty:
            st.bar_chart(df.set_index("MaCN")["TongHoaHong"])

    with tab3:
        ma = st.text_input("Mã nhân viên", "NV00101")
        bl = query(
            "SELECT Nam, Thang, LuongCoBan, TongHoaHong, TongThucLanh FROM dbo.BANG_LUONG_THANG "
            "WHERE MaNV = ? ORDER BY Nam, Thang", (ma,))
        st.dataframe(bl)
        if not bl.empty:
            c1, c2 = st.columns(2)
            nam = c1.number_input("Năm xem chi tiết", 2000, 2100, int(bl["Nam"].max()), key="ct_nam")
            thang = c2.number_input("Tháng xem chi tiết", 1, 12, int(bl[bl["Nam"] == bl["Nam"].max()]["Thang"].max()),
                                    key="ct_thang")
            st.markdown("**Chi tiết hoa hồng (tách theo chi nhánh và chính sách)**")
            st.dataframe(query(
                "SELECT MaCN, MaChinhSach, SoBuoi, DonGia, ThanhTien FROM dbo.CHI_TIET_HOA_HONG "
                "WHERE MaNV = ? AND Nam = ? AND Thang = ? ORDER BY MaCN, MaChinhSach",
                (ma, int(nam), int(thang))))
