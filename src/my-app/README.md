# FitLife Hub

Ứng dụng Next.js App Router cho quản lý phòng tập, chi nhánh, lịch PT, hội viên, gói tập và bán hàng. Dữ liệu lưu trên SQL Server; các luồng PT/hội viên có chế độ demo trong bộ nhớ.

## Chức năng

- **Quản lý** `/quan-ly/*`: tổng quan, lịch PT, gói dịch vụ, quản lý chi nhánh, lịch sử, hội viên sắp hết hạn, tài khoản và nhật ký.
- **Huấn luyện viên** `/pt/*`: lịch dạy và lịch sử cá nhân.
- **Hội viên** `/hoi-vien/*`: xem gói, đặt/hủy lịch PT.
- **Lễ tân** `/le-tan/*`: tra cứu hội viên, đặt và hủy lịch trong chi nhánh được gán.
- **Bán hàng** `/ban-hang/*`: tra cứu hội viên, sản phẩm/tồn kho, hóa đơn và đơn đặt trước. Quản lý và nhân viên bán hàng được cấp tài khoản mới có thể truy cập; nhân viên bán hàng chỉ thao tác trong chi nhánh đã liên kết với tài khoản.

Hội viên có thể tự đăng ký tại `/dang-ky`; trang này chỉ tạo tài khoản `HoiVien`. Nhân viên và quản lý phải được quản trị viên cấp tài khoản. Username có hậu tố tự động theo vai trò: `@QLCN`, `@HV`, `@HLV`, `@LT`, `@NVBH`.

Các cổng quản lý, PT, hội viên và lễ tân kiểm tra phiên/vai trò tại layout/API. Nhân viên bán hàng dùng giao diện bán hàng nhưng không có quyền quản lý tài khoản hay cấu hình chi nhánh. `DEMO_MA_NV` chỉ dùng để chọn nhân viên cho luồng bán hàng cũ khi chưa có phiên NVBH.

## SQL Server

Chạy lần lượt các script trong database `FitLifeHub`:

1. `data/DATA.sql`
2. `data/01_bo_sung_schema.sql`
3. `data/02_du_lieu_demo.sql`
4. `data/03_don_dat_truoc.sql`
5. `data/02_TaiKhoan_NhatKy.sql`
6. `data/04_role_username_migration.sql`
7. `src/my-app/prisma/manual/branch-management.sql`

Các script bổ sung có thể chạy lại theo ghi chú trong từng file. Không chạy `DATA.sql` trên database đã có dữ liệu. `04_role_username_migration.sql` cập nhật các username hiện có bằng hậu tố theo vai trò, nên cần chạy một lần trước khi đăng nhập lại. Ứng dụng dùng `mssql` cho các luồng lịch/tài khoản và Prisma 7 với `DATABASE_URL` cho chi nhánh/bán hàng. Không chạy `prisma db pull` hoặc `db push`; schema Prisma được quản lý trong repo.

## Cấu hình và chạy

Từ thư mục `src/my-app`, sao chép `.env.example` thành `.env` và `.env.local`, rồi điền cấu hình SQL Server và một `AUTH_SECRET` ngẫu nhiên dài tối thiểu 16 ký tự. `DATABASE_URL` cần trỏ cùng database với `DB_SERVER`/`DB_NAME`.

```powershell
npm install
npm run prisma:generate
npm test
npm run lint
npm run build
npm run dev
```

Mở `http://localhost:3000`. Chế độ demo dùng các tài khoản `pt101@HLV`, `hv1@HV`, `quanly@QLCN`, `letan201@LT`, `nvbh202@NVBH`, cùng mật khẩu `Demo@12345`. Luồng chi nhánh và bán hàng cần SQL Server và dữ liệu mẫu; tạo tài khoản quản lý ban đầu trên database bằng:

```powershell
npm run seed:accounts -- --user quanly --name "Quan tri" --sample 3
```

Mật khẩu mới được in một lần. Đặt `COOKIE_SECURE=true` khi chạy sau HTTPS.

## Bảo mật

Mật khẩu được băm scrypt; cookie phiên ký HMAC, HttpOnly và SameSite=Lax. Tài khoản bị khóa sau 5 lần đăng nhập sai; API kiểm tra vai trò và Origin cho yêu cầu thay đổi dữ liệu; truy vấn SQL dùng tham số. Các giới hạn còn lại gồm rate-limit theo IP, quy trình quên mật khẩu và phân quyền quản lý theo chi nhánh.
