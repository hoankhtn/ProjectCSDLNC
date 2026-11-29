"""FitLife Hub - ung dung mo phong phan he Nhan su & Dieu chuyen.
Chay: streamlit run app.py
"""
import streamlit as st

from db import DbError
from views import benchmark, luong_hoa_hong, nhan_vien, thao_tac, tong_quan

st.set_page_config(page_title="FitLife Hub - Nhân sự", layout="wide")

PAGES = {
    "Tổng quan": tong_quan.render,
    "Nhân viên: tìm kiếm và hồ sơ": nhan_vien.render,
    "Điều chuyển, đổi lương, nghỉ việc": thao_tac.render,
    "Lương và hoa hồng PT": luong_hoa_hong.render,
    "Đo hiệu năng trước/sau": benchmark.render,
}

st.sidebar.title("FitLife Hub")
st.sidebar.caption("Phân hệ Nhân sự và Điều chuyển")
choice = st.sidebar.radio("Menu", list(PAGES))

try:
    PAGES[choice]()
except FileNotFoundError as exc:
    st.error(str(exc))
except DbError as exc:
    st.error(f"Lỗi cơ sở dữ liệu: {exc}")
