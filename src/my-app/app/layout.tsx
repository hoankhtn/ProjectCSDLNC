import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quản lý chi nhánh | FitLife Hub",
  description: "Quản lý địa điểm, giờ hoạt động và dịch vụ của các cơ sở FitLife Hub.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
