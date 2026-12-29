# FitLife Hub — Hệ thống 12 chi nhánh (2 cấp: Công ty & Chi nhánh)

Next.js (App Router) + API route handlers + SQL Server (`mssql`). Thiết kế hợp nhất với yêu cầu đồ án môn **CSC12002 - Cơ sở dữ liệu nâng cao (Nhóm 4)**.

## 6 vai trò theo ERD & chuyên biệt hóa `NHAN_VIEN`
- **Cấp Công ty / Ban giám đốc** (`BanGiamDoc` → `/cong-ty/*`): doanh thu toàn hệ thống & so sánh 12 chi nhánh, gói dịch vụ top 6 tháng, tỷ lệ phân bổ hạng hội viên (Silver / Gold / Platinum) & đối soát đêm `sp_DoiSoatDem`, quản lý nhân sự toàn hệ thống (điều chuyển `sp_DieuChuyenNhanVien`, cập nhật lương `sp_CapNhatLuong`, tính lương & hoa hồng `sp_TinhLuongThang`, đối chiếu `NS1e`), danh mục gói, tài khoản 6 vai trò, nhật ký thao tác.
- **Cấp Chi nhánh** (`/chi-nhanh/*`): dữ liệu tự động khóa theo chi nhánh công tác (riêng `BanGiamDoc` được chuyển đổi giữa 12 chi nhánh).
  - `QuanLyCN` (Quản lý chi nhánh): xem đầy đủ chức năng chi nhánh gồm doanh thu, check-in, đặt lịch PT, thanh toán, bán chạy, tồn kho, hiệu suất HLV (PT), hội viên sắp hết hạn / lâu ngày chưa quay lại, bật/tắt dịch vụ CN.
  - `LeTan` (Lễ tân): check-in/check-out cổng (`sp_CheckIn_HoiVien`), đặt lịch PT 1-1, lịch sử & hủy lịch, hội viên sắp hết hạn / chưa quay lại.
  - `BanHang` (Nhân viên bán hàng): thanh toán gói tập (`sp_ThanhToanGoiTap`) & bán sản phẩm bán lẻ (`sp_BanSanPham`), doanh thu, top bán chạy, tồn kho (`sp_DieuChinhTonKho`), hội viên sắp hết hạn.
- **Huấn luyện viên (PT)** (`PT` → `/pt/*`): lịch dạy, xác nhận hoàn thành buổi tập, xem phiếu lương & chi tiết hoa hồng tách theo chi nhánh / chính sách ngày tập.
- **Hội viên** (`HoiVien` → `/hoi-vien/*`): thẻ hạng & điểm Loyalty (1 điểm = 100.000₫), lịch sử tích điểm & check-in, gói tập của tôi, đặt/hủy lịch PT và **đánh giá buổi tập (1–5 sao)**.

## 5 vấn đề trọng tâm của đồ án đã giải quyết trên web
1. **Nghẽn Check-in giờ cao điểm (17h–20h)**: `/chi-nhanh/check-in` gọi `sp_CheckIn_HoiVien` + Filtered Covering Index `IX_HVGoi_CheckIn`, hiển thị trực tiếp thời gian xử lý (mục tiêu < 50 ms).
2. **Xung đột đặt lịch HLV (Overbooking)**: `/chi-nhanh/dat-lich` dùng 3 lớp (`sp_getapplock`, Filtered Unique Index, Trigger) kèm nút **Test 2 request đồng thời**.
3. **Bùng nổ Log & Báo cáo chậm**: `/chi-nhanh/check-in` lọc khoảng nửa mở SARGable `[Từ, Đến)` trên `ThoiGianVao` (partition Elimination); `/chi-nhanh/doanh-thu` và `/cong-ty` đọc bảng tổng hợp `TH_DOANH_THU_NGAY` và hỗ trợ đối soát trực tiếp với `HOA_DON`.
4. **Tính lại hạng hội viên quá tải**: `/chi-nhanh/thanh-toan` cộng gia tăng `TongChiTieuNam`, `DiemLoyalty` (1 điểm = 100.000₫) & `MaHang` ngay khi lập hóa đơn; `/cong-ty/phan-tich` có nút chạy `sp_DoiSoatDem` và xem `NHAT_KY_DOI_SOAT`.
5. **Sai lệch lịch sử điều chuyển & hoa hồng PT**: `/cong-ty/nhan-su` quản lý `LICH_SU_CONG_TAC`, `LICH_SU_LUONG`, hàm `fn_ChiNhanhTaiThoiDiem`, tra cứu `NS1c`, tính lương `sp_TinhLuongThang` và bảng đối chiếu `NS1e` (thiết kế cũ vs mới).

## Cài đặt SQL Server
1. Chạy lần lượt:
   - `data/DATA.sql`
   - `data/02_TaiKhoan_NhatKy.sql`
   - `data/03_NangCap_VaiTro_DoiSoat.sql` (cập nhật 6 vai trò ERD, `NHAT_KY_DOI_SOAT`, `sp_DoiSoatDem`, `CHI_TIET_HOA_DON_SP`, `sp_BanSanPham`, `DANH_GIA_PT`, chuẩn hóa 1 điểm = 100.000₫).
2. Sao chép `.env.example` → `.env.local` và điền thông tin kết nối + `AUTH_SECRET`.
3. Tạo tài khoản mẫu trên DB:
   `npm run seed:accounts -- --user bangiamdoc --name "Ban giám đốc" --sample 3`
4. `npm install && npm run dev`

## Chế độ demo (không cần SQL Server)
Khi chưa cấu hình `DB_SERVER`, web tự chạy bộ dữ liệu mẫu 12 chi nhánh. Mật khẩu chung: `Demo@12345`:
- `bangiamdoc` (Ban giám đốc — Cấp Công ty)
- `qlcn1` (Quản lý chi nhánh Quận 1)
- `letan1` (Lễ tân Quận 1)
- `banhang1` (Nhân viên bán hàng Quận 1)
- `pt101` (PT #101 — có lịch sử điều chuyển giữa tháng để demo `NS1e` & tách hoa hồng)
- `hv1` (Hội viên #1)
