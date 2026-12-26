# FitLife Hub — Quản lý PT & gói tập

Next.js (App Router) + API route handlers + SQL Server (`mssql`). Tông màu trắng – vàng – đen.

## 3 cổng theo vai trò
- **Quản lý** `/quan-ly/*`: đặt lịch PT hộ hội viên, gói theo chi nhánh, tra cứu và hủy lịch, hội viên sắp hết hạn, quản lý tài khoản, nhật ký thao tác.
- **Huấn luyện viên** `/pt/*`: chỉ xem lịch dạy và lịch sử của chính mình.
- **Hội viên** `/hoi-vien/*`: xem gói của mình, tự đặt lịch PT, xem và hủy lịch của mình.

Phân quyền kiểm tra ở hai tầng: layout từng cổng (sai vai trò thì chuyển về cổng của mình) và mọi API (`guard()` trong `lib/auth.ts`). Danh tính hội viên/PT lấy từ phiên đăng nhập, không nhận từ trình duyệt.

## Cài đặt
1. Chạy `data/DATA.sql`, rồi `data/02_TaiKhoan_NhatKy.sql` trong SQL Server (tạo bảng TAI_KHOAN, NHAT_KY).
2. `cp .env.example .env.local`, điền kết nối DB và AUTH_SECRET (xem chú thích trong file).
3. `npm install`
4. Tạo tài khoản quản lý đầu tiên:
   `npm run seed:accounts -- --user quanly --name "Quan tri" --sample 3`
   Mật khẩu in ra màn hình một lần. `--sample 3` tạo thêm 3 PT và 3 hội viên mẫu. Sau đó quản lý tạo thêm trên giao diện.
5. `npm run dev` rồi mở http://localhost:3000

Không khai báo DB_SERVER thì web chạy chế độ demo (dữ liệu trong bộ nhớ). Tài khoản demo: quanly, pt101, hv1; mật khẩu Demo@12345.

## Bảo mật đã làm
- Mật khẩu băm scrypt kèm salt; cookie phiên ký HMAC, HttpOnly, SameSite=Lax (đặt COOKIE_SECURE=true khi có HTTPS).
- Khóa 15 phút sau 5 lần đăng nhập sai; tài khoản bị khóa mất phiên ngay.
- Chặn CSRF bằng kiểm tra Origin; truy vấn SQL dùng tham số.
- Nhật ký thao tác: đăng nhập, đặt/hủy lịch, sửa gói, tạo/khóa tài khoản.

## Chưa làm
Giới hạn tần suất theo IP, quên mật khẩu qua email, triển khai HTTPS, phân quyền quản lý theo chi nhánh (hiện quản lý thấy toàn hệ thống), test tự động.
