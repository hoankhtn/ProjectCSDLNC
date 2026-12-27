import type { Metadata } from "next";
import "./globals.css";
import "./auth.css";
import "./portal.css";
import { ToastHost, ToastProvider } from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: "FitLife Hub",
  description: "Hệ thống quản lý PT, gói tập và hội viên FitLife Hub.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="h-full">
      <body className="min-h-full">
        <ToastProvider>
          {children}
          <ToastHost />
        </ToastProvider>
      </body>
    </html>
  );
}
