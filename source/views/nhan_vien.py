import datetime as dt

import streamlit as st

from db import DbError, call_proc, query

CHUC_VU = ["PT", "Le tan", "Quan ly chi nhanh", "Nhan vien ban hang"]
NEXT_ID_SQL = (
    "SELECT 'NV' + RIGHT('00000' + CAST(ISNULL(MAX(CAST(SUBSTRING(MaNV, 3, 10) AS INT)), 0) + 1 "
    "AS VARCHAR(10)), 5) AS Ma FROM dbo.NHAN_VIEN"
)


def render():
    st.header("Nhân viên: tìm kiếm và hồ sơ")
    chi_nhanh = query("SELECT MaCN FROM dbo.CHI_NHANH ORDER BY MaCN")["MaCN"].tolist()

    c1, c2, c3, c4 = st.columns(4)
    cn = c1.selectbox("Chi nhánh", ["Tất cả"] + chi_nhanh)
    cv = c2.selectbox("Chức vụ", ["Tất cả"] + CHUC_VU)
    tt = c3.selectbox("Trạng thái", ["Tất cả", "Dang lam", "Nghi viec"], index=1)
    kw = c4.text_input("Từ khóa (mã hoặc tên)")

    conds, params = [], []
    if cn != "Tất cả":
        conds.append("MaCN = ?")
        params.append(cn)
    if cv != "Tất cả":
        conds.append("ChucVu = ?")
        params.append(cv)
    if tt != "Tất cả":
        conds.append("TrangThai = ?")
        params.append(tt)
    if kw.strip():
        conds.append("(MaNV LIKE ? OR HoTen LIKE ?)")
        params += [f"%{kw.strip()}%"] * 2
    where = ("WHERE " + " AND ".join(conds)) if conds else ""

    df = query(
        "SELECT TOP (500) MaNV, HoTen, SDT, MaCN, ChucVu, LuongCoBan, NgayVaoLam, TrangThai "
        f"FROM dbo.NHAN_VIEN {where} ORDER BY MaNV",
        params,
    )
    st.caption(f"{len(df)} dòng (tối đa 500) - {df.attrs['ms']:.1f} ms")
    st.dataframe(df)

    if not df.empty:
        st.subheader("Hồ sơ chi tiết")
        ma = st.selectbox("Chọn nhân viên", df["MaNV"].tolist())
        left, right = st.columns(2)
        left.markdown("**Lịch sử công tác**")
        left.dataframe(
            query(
                "SELECT NgayBatDau, NgayKetThuc, MaCN, ChucVu FROM dbo.LICH_SU_CONG_TAC "
                "WHERE MaNV = ? ORDER BY NgayBatDau DESC",
                (ma,),
            )
        )
        right.markdown("**Lịch sử lương**")
        right.dataframe(
            query(
                "SELECT NgayHieuLuc, NgayHetHieuLuc, MucLuong FROM dbo.LICH_SU_LUONG "
                "WHERE MaNV = ? ORDER BY NgayHieuLuc DESC",
                (ma,),
            )
        )

    with st.expander("Thêm nhân viên mới"):
        default_id = query(NEXT_ID_SQL)["Ma"].iloc[0]
        with st.form("them_nv"):
            a1, a2 = st.columns(2)
            ma_nv = a1.text_input("Mã NV", value=default_id)
            ho_ten = a2.text_input("Họ tên")
            b1, b2, b3 = st.columns(3)
            sdt = b1.text_input("SĐT")
            cn_moi = b2.selectbox("Chi nhánh", chi_nhanh, key="them_cn")
            cv_moi = b3.selectbox("Chức vụ", CHUC_VU, key="them_cv")
            d1, d2 = st.columns(2)
            luong = d1.number_input("Lương cơ bản", min_value=1.0, value=8_000_000.0, step=100_000.0)
            ngay = d2.date_input("Ngày vào làm", value=dt.date.today())
            submitted = st.form_submit_button("Thêm nhân viên")
        if submitted:
            try:
                call_proc(
                    "EXEC dbo.sp_ThemNhanVien @MaNV=?, @MaCN=?, @HoTen=?, @SDT=?, "
                    "@ChucVu=?, @LuongCoBan=?, @NgayVaoLam=?",
                    (ma_nv.strip(), cn_moi, ho_ten.strip(), sdt.strip(), cv_moi, luong, ngay),
                )
                st.success(f"Đã thêm nhân viên {ma_nv}.")
            except DbError as exc:
                st.error(f"Không thêm được: {exc}")
