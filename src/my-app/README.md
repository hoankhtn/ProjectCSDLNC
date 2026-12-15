# FitLife Hub — Quản lý chi nhánh

Trang quản lý chi nhánh chạy trên Next.js, React, Tailwind CSS và Prisma 7 với SQL Server. Trình duyệt gọi Next.js API; Prisma và `DATABASE_URL` chỉ được dùng phía server.

## Database

Database mẫu được tạo bằng `..\..\data\DATA.sql`. Cấu hình `DATABASE_URL` trong `.env` để trỏ tới database `FitLifeHub`, sau đó chạy một lần phần mở rộng cần cho trang quản lý:

```powershell
npx prisma db execute --file prisma/manual/branch-management.sql
npx prisma db pull
npx prisma generate
```

Script bổ sung mã chi nhánh duy nhất và trạng thái hoạt động, giữ nguyên các bản ghi hiện có. Không chạy lại `DATA.sql` trên database đã có bảng.

## Chạy ứng dụng

```powershell
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

## Kiểm tra

```powershell
npm test
npm run lint
npm run build
```

## Cấu trúc chính

- `app/`: route giao diện và API `/api/branches`.
- `src/components/`: layout, danh sách chi nhánh, drawer và các thành phần giao diện.
- `src/features/BranchManagementPage.tsx`: trang quản lý và điều phối tương tác.
- `src/hooks/`: nạp dữ liệu, debounce tìm kiếm và hành vi dialog.
- `src/services/branchService.ts`: lớp HTTP CRUD, tách khỏi giao diện.
- `src/server/branchRepository.ts`: truy vấn SQL Server và ánh xạ dữ liệu.
- `src/data/seedBranches.ts`, `src/types/`, `src/utils/`: dữ liệu mẫu, kiểu dữ liệu và logic dùng chung.
